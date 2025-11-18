/**
 * Contract Loader - ESM wrapper for the compiled CommonJS contract
 * 
 * The compiled contract is CommonJS (.cjs) but we need to use it in ESM (browser).
 * This wrapper handles loading the contract using a fetch and eval approach.
 * 
 * Note: The polyfills.ts file sets up the global require/module/exports before this runs.
 */

// Contract module cache
let contractModule: any = null;
let loading: Promise<any> | null = null;

export async function loadContract() {
  if (contractModule) {
    return contractModule;
  }

  if (loading) {
    return loading;
  }

  loading = (async () => {
    try {
      console.log('📦 Loading compiled contract...');
      
      // Fetch and execute the CJS module
      const response = await fetch('/compiled/contract/index.cjs');
      if (!response.ok) {
        throw new Error(`Failed to fetch contract: ${response.statusText}`);
      }
      
      const code = await response.text();
      
      // Reset module.exports
      (window as any).module = { exports: {} };
      (window as any).exports = (window as any).module.exports;
      
      // Execute the code
      const func = new Function('require', 'module', 'exports', code);
      func((window as any).require, (window as any).module, (window as any).exports);
      
      contractModule = (window as any).module.exports;
      console.log('✅ Contract module loaded successfully');
      
      return contractModule;
    } catch (error) {
      console.error('❌ Failed to load contract module:', error);
      loading = null;
      throw error;
    }
  })();

  return loading;
}
