import { createContext, useCallback, useContext, useState } from "react";

const DrawerContext = createContext(null);

export const DRAWER_ENTITIES = ["transaction", "budget", "category"];

export function DrawerProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [entityType, setEntityType] = useState("transaction");
  const [drawerProps, setDrawerProps] = useState({});

  const openDrawer = useCallback((type = "transaction", props = {}) => {
    const resolvedType = DRAWER_ENTITIES.includes(type) ? type : "transaction";
    setEntityType(resolvedType);
    setDrawerProps(props || {});
    setIsOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
  }, []);

  const switchEntity = useCallback((type) => {
    if (DRAWER_ENTITIES.includes(type)) {
      setEntityType(type);
    }
  }, []);

  return (
    <DrawerContext.Provider
      value={{
        isOpen,
        entityType,
        drawerProps,
        openDrawer,
        closeDrawer,
        switchEntity,
      }}
    >
      {children}
    </DrawerContext.Provider>
  );
}

export function useDrawer() {
  const ctx = useContext(DrawerContext);
  if (!ctx) throw new Error("useDrawer must be used within DrawerProvider");
  return ctx;
}

