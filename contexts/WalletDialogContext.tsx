"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface WalletDialogContextType {
  isWalletDialogOpen: boolean;
  openWalletDialog: () => void;
  closeWalletDialog: () => void;
}

const WalletDialogContext = createContext<WalletDialogContextType | undefined>(
  undefined
);

export function WalletDialogProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isWalletDialogOpen, setIsWalletDialogOpen] = useState(false);

  const openWalletDialog = () => setIsWalletDialogOpen(true);
  const closeWalletDialog = () => setIsWalletDialogOpen(false);

  return (
    <WalletDialogContext.Provider
      value={{ isWalletDialogOpen, openWalletDialog, closeWalletDialog }}
    >
      {children}
    </WalletDialogContext.Provider>
  );
}

export function useWalletDialog() {
  const context = useContext(WalletDialogContext);
  if (context === undefined) {
    throw new Error(
      "useWalletDialog must be used within a WalletDialogProvider"
    );
  }
  return context;
}

