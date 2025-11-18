/**
 * Browser polyfills for CommonJS modules
 * Must be imported BEFORE any other modules that might need these
 */

// Setup module/exports/require globals for CommonJS compatibility FIRST
if (typeof globalThis !== 'undefined') {
  // Create a module object
  if (!(globalThis as any).module) {
    (globalThis as any).module = { exports: {} };
  }
  
  // Create exports reference
  if (!(globalThis as any).exports) {
    (globalThis as any).exports = (globalThis as any).module.exports;
  }
  
  // Create require function with lazy loading
  if (!(globalThis as any).require) {
    (globalThis as any).require = function(moduleName: string) {
      // Handle @midnight-ntwrk/compact-runtime specially
      if (moduleName === '@midnight-ntwrk/compact-runtime') {
        // This will be set by contract-loader
        return (globalThis as any).__compactRuntime;
      }
      
      // Handle @midnight-ntwrk/onchain-runtime
      if (moduleName === '@midnight-ntwrk/onchain-runtime') {
        return (globalThis as any).__onchainRuntime;
      }
      
      // Handle ./version (relative import from compact-runtime)
      if (moduleName === './version') {
        // Return version info from compact-runtime
        return {
          versionString: (globalThis as any).__compactRuntime?.versionString || '0.9.0'
        };
      }
      
      // Handle ./contract-dependencies (relative import from compact-runtime)
      if (moduleName === './contract-dependencies') {
        // Return contract dependencies from compact-runtime
        const cr = (globalThis as any).__compactRuntime;
        return {
          contractDependencies: cr?.contractDependencies
        };
      }
      
      // Handle object-inspect (used by compact-runtime for debugging)
      if (moduleName === 'object-inspect') {
        // Provide a minimal implementation
        return function inspect(obj: any): string {
          if (obj === null) return 'null';
          if (obj === undefined) return 'undefined';
          if (typeof obj === 'string') return `"${obj}"`;
          if (typeof obj === 'number' || typeof obj === 'boolean') return String(obj);
          if (typeof obj === 'bigint') return `${obj}n`;
          if (Array.isArray(obj)) return `[${obj.map(inspect).join(', ')}]`;
          if (typeof obj === 'object') {
            const entries = Object.entries(obj).map(([k, v]) => `${k}: ${inspect(v)}`);
            return `{ ${entries.join(', ')} }`;
          }
          return String(obj);
        };
      }
      
      // For other modules, throw error
      throw new Error(`Module not found: ${moduleName}`);
    };
  }
}

console.log('✅ CommonJS polyfills initialized');

// NOW import the modules after polyfills are set up
import * as onchainRuntime from '@midnight-ntwrk/onchain-runtime';
import * as compactRuntime from '@midnight-ntwrk/compact-runtime';

// Store them globally
(globalThis as any).__onchainRuntime = onchainRuntime;
(globalThis as any).__compactRuntime = compactRuntime;

console.log('✅ Midnight runtime modules loaded');
