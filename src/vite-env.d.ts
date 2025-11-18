/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CONTRACT_ADDRESS?: string
  readonly VITE_MIDNIGHT_RPC?: string
  readonly VITE_PROOF_SERVER?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
