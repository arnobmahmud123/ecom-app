"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type TabsContextValue = {
  activeValue: string;
  baseId: string;
  setActiveValue: (value: string) => void;
};

const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = React.useContext(TabsContext);

  if (!context) {
    throw new Error("Tabs components must be used within <Tabs>.");
  }

  return context;
}

type TabsProps = React.ComponentPropsWithoutRef<"div"> & {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
};

const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ className, defaultValue, value, onValueChange, children, ...props }, ref) => {
    const generatedId = React.useId();
    const [internalValue, setInternalValue] = React.useState(defaultValue ?? "");
    const activeValue = value ?? internalValue;

    const setActiveValue = React.useCallback(
      (nextValue: string) => {
        if (value === undefined) {
          setInternalValue(nextValue);
        }

        onValueChange?.(nextValue);
      },
      [onValueChange, value]
    );

    return (
      <TabsContext.Provider
        value={{
          activeValue,
          baseId: generatedId,
          setActiveValue
        }}
      >
        <div ref={ref} className={cn(className)} {...props}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  }
);
Tabs.displayName = "Tabs";

const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={cn("inline-flex h-10 items-center rounded-xl bg-muted p-1", className)}
      {...props}
    />
  )
);
TabsList.displayName = "TabsList";

type TabsTriggerProps = React.ComponentPropsWithoutRef<"button"> & {
  value: string;
};

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, value, onClick, ...props }, ref) => {
    const { activeValue, baseId, setActiveValue } = useTabsContext();
    const isActive = activeValue === value;

    return (
      <button
        ref={ref}
        id={`${baseId}-trigger-${value}`}
        role="tab"
        type="button"
        aria-selected={isActive}
        aria-controls={`${baseId}-content-${value}`}
        data-state={isActive ? "active" : "inactive"}
        className={cn(
          "inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm",
          className
        )}
        onClick={(event) => {
          onClick?.(event);

          if (!event.defaultPrevented) {
            setActiveValue(value);
          }
        }}
        {...props}
      />
    );
  }
);
TabsTrigger.displayName = "TabsTrigger";

type TabsContentProps = React.ComponentPropsWithoutRef<"div"> & {
  value: string;
};

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, value, children, ...props }, ref) => {
    const { activeValue, baseId } = useTabsContext();
    const isActive = activeValue === value;

    return (
      <div
        ref={ref}
        id={`${baseId}-content-${value}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-trigger-${value}`}
        data-state={isActive ? "active" : "inactive"}
        hidden={!isActive}
        className={cn("mt-4", className)}
        {...props}
      >
        {isActive ? children : null}
      </div>
    );
  }
);
TabsContent.displayName = "TabsContent";

export { Tabs, TabsContent, TabsList, TabsTrigger };
