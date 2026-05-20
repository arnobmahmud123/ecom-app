export type RxNormConcept = {
  rxcui: string;
  name: string;
  tty: string;
  synonym?: string;
};

export async function searchRxNormConcepts(name: string) {
  const response = await fetch(`https://rxnav.nlm.nih.gov/REST/drugs.json?name=${encodeURIComponent(name)}`, {
    headers: {
      "User-Agent": "ShasthoCareBD-Import/1.0 (+reference medicine sync)",
    },
  });

  if (!response.ok) {
    throw new Error(`RxNorm request failed (${response.status})`);
  }

  const payload = (await response.json()) as {
    drugGroup?: {
      conceptGroup?: Array<{
        tty?: string;
        conceptProperties?: RxNormConcept[];
      }>;
    };
  };

  return (payload.drugGroup?.conceptGroup ?? []).flatMap((group) => group.conceptProperties ?? []);
}

export async function pickRxNormConcept(name: string) {
  const concepts = await searchRxNormConcepts(name);
  const normalized = name.toLowerCase();

  return (
    concepts.find((item) => item.name.toLowerCase().includes(normalized) || item.synonym?.toLowerCase().includes(normalized)) ??
    concepts[0] ??
    null
  );
}
