import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import tls from "node:tls";

const BEXIMCO_HOST = "www.beximcopharma.com";
const BEXIMCO_PORT = 443;
const BEXIMCO_PATH = "/websocket";
const DDP_VERSION = "1";
const DDP_SUPPORT = ["1", "pre2", "pre1"];

type DdpMessage = {
  msg?: string;
  id?: string;
  subs?: string[];
  error?: { message?: string };
  collection?: string;
  fields?: Record<string, unknown>;
  cleared?: string[];
} & Record<string, unknown>;

type WebSocketFrame = {
  fin: boolean;
  opcode: number;
  payload: Buffer;
};

type BeximcoProductDoc = {
  id: string;
  productName?: string;
  productAlias?: string;
  productGenericId?: string | number;
  productTgId?: string | number;
  productDose?: string;
  shortDesc?: string;
  description?: string;
  thumbUrl?: string;
  productUrl?: string;
  productTwoUrl?: string;
  productThreeUrl?: string;
  productFourUrl?: string;
  productFiveUrl?: string;
  pdfUrl?: string;
  packSize?: string;
  brandDesc?: string;
};

type BeximcoGenericDoc = {
  id: string;
  genericTitle?: string;
  genericAlias?: string;
};

type BeximcoTherapeuticDoc = {
  id: string;
  TgName?: string;
  TgAlias?: string;
  imageUrl?: string;
};

export type BeximcoCatalogRecord = BeximcoProductDoc & {
  genericName?: string;
  therapeuticClass?: string;
};

function encodeClientFrame(payload: string, opcode = 0x1) {
  const payloadBuffer = Buffer.from(payload);
  const maskKey = crypto.randomBytes(4);
  const header: number[] = [0x80 | opcode];

  if (payloadBuffer.length < 126) {
    header.push(0x80 | payloadBuffer.length);
  } else if (payloadBuffer.length < 65536) {
    header.push(0x80 | 126, (payloadBuffer.length >> 8) & 0xff, payloadBuffer.length & 0xff);
  } else {
    const sizeBuffer = Buffer.alloc(8);
    sizeBuffer.writeBigUInt64BE(BigInt(payloadBuffer.length));
    header.push(0x80 | 127, ...sizeBuffer);
  }

  const maskedPayload = Buffer.alloc(payloadBuffer.length);
  for (let index = 0; index < payloadBuffer.length; index += 1) {
    maskedPayload[index] = payloadBuffer[index] ^ maskKey[index % 4];
  }

  return Buffer.concat([Buffer.from(header), maskKey, maskedPayload]);
}

function tryDecodeFrame(buffer: Buffer): { frame: WebSocketFrame; bytesConsumed: number } | null {
  if (buffer.length < 2) return null;

  const first = buffer[0];
  const second = buffer[1];
  const fin = (first & 0x80) === 0x80;
  const opcode = first & 0x0f;
  let offset = 2;
  let payloadLength = second & 0x7f;

  if (payloadLength === 126) {
    if (buffer.length < offset + 2) return null;
    payloadLength = buffer.readUInt16BE(offset);
    offset += 2;
  } else if (payloadLength === 127) {
    if (buffer.length < offset + 8) return null;
    const rawLength = Number(buffer.readBigUInt64BE(offset));
    if (!Number.isSafeInteger(rawLength)) {
      throw new Error("Beximco websocket payload exceeded safe integer size.");
    }
    payloadLength = rawLength;
    offset += 8;
  }

  const masked = (second & 0x80) === 0x80;
  let maskKey: Buffer | undefined;
  if (masked) {
    if (buffer.length < offset + 4) return null;
    maskKey = buffer.subarray(offset, offset + 4);
    offset += 4;
  }

  if (buffer.length < offset + payloadLength) return null;

  const payload = Buffer.from(buffer.subarray(offset, offset + payloadLength));
  if (masked && maskKey) {
    for (let index = 0; index < payload.length; index += 1) {
      payload[index] ^= maskKey[index % 4];
    }
  }

  return {
    frame: {
      fin,
      opcode,
      payload,
    },
    bytesConsumed: offset + payloadLength,
  };
}

class RawWebSocketClient {
  private socket: tls.TLSSocket | null = null;
  private emitter = new EventEmitter();
  private handshakeBuffer = Buffer.alloc(0);
  private frameBuffer = Buffer.alloc(0);
  private handshakeComplete = false;

  async connect() {
    if (this.socket) return;

    await new Promise<void>((resolve, reject) => {
      const socket = tls.connect(
        {
          host: BEXIMCO_HOST,
          port: BEXIMCO_PORT,
          servername: BEXIMCO_HOST,
          rejectUnauthorized: false,
        },
        () => {
          const key = crypto.randomBytes(16).toString("base64");
          const request = [
            `GET ${BEXIMCO_PATH} HTTP/1.1`,
            `Host: ${BEXIMCO_HOST}`,
            "Upgrade: websocket",
            "Connection: Upgrade",
            `Sec-WebSocket-Key: ${key}`,
            "Sec-WebSocket-Version: 13",
            "Origin: https://www.beximcopharma.com",
            "\r\n",
          ].join("\r\n");

          socket.write(request);
        },
      );

      socket.on("data", (chunk) => {
        if (!this.handshakeComplete) {
          this.handshakeBuffer = Buffer.concat([this.handshakeBuffer, chunk]);
          const headerEnd = this.handshakeBuffer.indexOf("\r\n\r\n");
          if (headerEnd === -1) return;

          const headerText = this.handshakeBuffer.subarray(0, headerEnd).toString("utf8");
          if (!headerText.includes("101")) {
            reject(new Error(`Beximco websocket handshake failed: ${headerText.split("\r\n")[0] ?? "unknown"}`));
            socket.destroy();
            return;
          }

          this.handshakeComplete = true;
          const remainder = this.handshakeBuffer.subarray(headerEnd + 4);
          this.handshakeBuffer = Buffer.alloc(0);
          if (remainder.length) {
            this.handleFrameChunk(remainder);
          }
          this.socket = socket;
          resolve();
          return;
        }

        this.handleFrameChunk(chunk);
      });

      socket.on("error", (error) => {
        this.emitter.emit("error", error);
        if (!this.handshakeComplete) {
          reject(error);
        }
      });

      socket.on("close", () => {
        this.emitter.emit("close");
      });
    });

    await this.send({
      msg: "connect",
      version: DDP_VERSION,
      support: DDP_SUPPORT,
    });

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error("Timed out waiting for Beximco DDP connect acknowledgement."));
      }, 15000);

      const onMessage = (message: DdpMessage) => {
        if (message.msg === "connected") {
          cleanup();
          resolve();
        }
      };

      const onError = (error: Error) => {
        cleanup();
        reject(error);
      };

      const cleanup = () => {
        clearTimeout(timeout);
        this.emitter.off("message", onMessage);
        this.emitter.off("error", onError);
      };

      this.emitter.on("message", onMessage);
      this.emitter.on("error", onError);
    });
  }

  private handleFrameChunk(chunk: Buffer) {
    this.frameBuffer = Buffer.concat([this.frameBuffer, chunk]);

    while (this.frameBuffer.length) {
      const decoded = tryDecodeFrame(this.frameBuffer);
      if (!decoded) break;

      this.frameBuffer = this.frameBuffer.subarray(decoded.bytesConsumed);
      this.handleFrame(decoded.frame);
    }
  }

  private handleFrame(frame: WebSocketFrame) {
    if (!frame.fin) return;

    if (frame.opcode === 0x1) {
      const payload = frame.payload.toString("utf8");
      try {
        const message = JSON.parse(payload) as DdpMessage;
        if (message.msg === "ping") {
          void this.send({ msg: "pong", ...(message.id ? { id: message.id } : {}) });
        }
        this.emitter.emit("message", message);
      } catch (error) {
        this.emitter.emit("error", error instanceof Error ? error : new Error("Invalid Beximco JSON frame."));
      }
      return;
    }

    if (frame.opcode === 0x8) {
      this.socket?.end();
      return;
    }

    if (frame.opcode === 0x9) {
      this.socket?.write(encodeClientFrame(frame.payload.toString("utf8"), 0x0a));
    }
  }

  async send(payload: Record<string, unknown>) {
    if (!this.socket) {
      throw new Error("Beximco websocket is not connected.");
    }

    this.socket.write(encodeClientFrame(JSON.stringify(payload)));
  }

  async subscribe<T extends Record<string, unknown>>(name: string, params: unknown[], collectionNames: string[]) {
    const subId = crypto.randomUUID();
    const docs = new Map<string, T>();

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error(`Timed out waiting for Beximco subscription "${name}".`));
      }, 25000);

      const onMessage = (message: DdpMessage) => {
        if (message.msg === "added" && message.collection && collectionNames.includes(message.collection)) {
          docs.set(String(message.id), {
            id: String(message.id),
            ...(message.fields ?? {}),
          } as unknown as T);
          return;
        }

        if (message.msg === "changed" && message.collection && collectionNames.includes(message.collection)) {
          const current = docs.get(String(message.id)) ?? ({ id: String(message.id) } as unknown as T);
          const next = {
            ...current,
            ...(message.fields ?? {}),
          } as T;

          for (const field of message.cleared ?? []) {
            delete (next as Record<string, unknown>)[field];
          }

          docs.set(String(message.id), next);
          return;
        }

        if (message.msg === "removed" && message.collection && collectionNames.includes(message.collection)) {
          docs.delete(String(message.id));
          return;
        }

        if (message.msg === "ready" && message.subs?.includes(subId)) {
          cleanup();
          resolve();
          return;
        }

        if (message.msg === "nosub" && message.id === subId) {
          cleanup();
          reject(new Error(message.error?.message ?? `Beximco subscription "${name}" failed.`));
        }
      };

      const onError = (error: Error) => {
        cleanup();
        reject(error);
      };

      const cleanup = () => {
        clearTimeout(timeout);
        this.emitter.off("message", onMessage);
        this.emitter.off("error", onError);
      };

      this.emitter.on("message", onMessage);
      this.emitter.on("error", onError);
      void this.send({
        msg: "sub",
        id: subId,
        name,
        params,
      });
    });

    await this.send({
      msg: "unsub",
      id: subId,
    });

    return [...docs.values()];
  }

  async close() {
    if (!this.socket) return;

    this.socket.end(encodeClientFrame("", 0x8));
    this.socket.destroySoon();
    this.socket = null;
  }
}

let beximcoCatalogPromise: Promise<BeximcoCatalogRecord[]> | null = null;

export async function getBeximcoCatalog() {
  if (!beximcoCatalogPromise) {
    beximcoCatalogPromise = (async () => {
      const client = new RawWebSocketClient();

      try {
        await client.connect();

        const [products, generics, therapeuticGroups] = await Promise.all([
          client.subscribe<BeximcoProductDoc>("productMgt.forBrand", [1000, "", "", ""], ["productMgt"]),
          client.subscribe<BeximcoGenericDoc>("genericMgt.dropDown", [], ["genericMgt"]),
          client.subscribe<BeximcoTherapeuticDoc>("tgMgt.Dropdown", [], ["tgMgt"]),
        ]);

        const genericMap = new Map(
          generics
            .map((item) => [String(item.id), item.genericTitle?.trim()] as const)
            .filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
        );
        const therapeuticMap = new Map(
          therapeuticGroups
            .map((item) => [String(item.id), item.TgName?.trim()] as const)
            .filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
        );

        return products
          .filter((item) => item.productAlias && item.productName)
          .map((item) => ({
            ...item,
            genericName:
              genericMap.get(String(item.productGenericId ?? "")) ??
              genericMap.get(String(Number(item.productGenericId ?? NaN))) ??
              undefined,
            therapeuticClass:
              therapeuticMap.get(String(item.productTgId ?? "")) ??
              therapeuticMap.get(String(Number(item.productTgId ?? NaN))) ??
              undefined,
          }));
      } finally {
        await client.close();
      }
    })();
  }

  return beximcoCatalogPromise;
}
