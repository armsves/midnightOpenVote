import { useMemo, useState } from 'react';

import {
  ContractActionBar,
  ContractStateWidget,
  TransactionForm,
} from '@openzeppelin/ui-builder-renderer';
import type {
  ContractAdapter,
  ContractSchema,
  ExecutionConfig,
  RenderFormSchema,
} from '@openzeppelin/ui-builder-types';
import { Card, CardContent } from '@openzeppelin/ui-builder-ui';
import { cn } from '@openzeppelin/ui-builder-utils';

// Props for GeneratedForm
interface GeneratedFormProps {
  adapter: ContractAdapter;
  isWalletConnected?: boolean;
}

/**
 * Generated Transaction Form for createProposal
 *
 * This component renders a form for interacting with a blockchain contract.
 * It uses the shared renderer package which ensures consistent behavior
 * with the preview in the builder app.
 */
export default function GeneratedForm({ adapter, isWalletConnected }: GeneratedFormProps) {
  // TODO: Enable this useEffect as a fallback?
  // If the adapter supports runtime schema loading (e.g., via Etherscan)
  // and the injected schema is missing or invalid, this could attempt to load it.
  /*
  const [contractSchema, setContractSchema] = useState<ContractSchema | null>(null);
  */
  const [isWidgetVisible, setIsWidgetVisible] = useState(false);
  const [loadError, _setLoadError] = useState<Error | null>(null);

  // Form schema generated from the builder and transformed by FormSchemaFactory
  // Memoized to maintain stable reference across re-renders and prevent form resets
  const formSchema: RenderFormSchema = useMemo(() => {
    return {
      layout: {
        columns: 1,
        spacing: 'normal',
        labelPosition: 'top',
      },
      validation: {
        mode: 'onChange',
        showErrors: 'inline',
      },
      theme: {},
      functionId: 'createProposal',
      title: 'CreateProposal Form',
      description: 'Form for interacting with the CreateProposal function.',
      contractAddress: '020036f9aa88b93ca7a0ef5b13eb44061c3a38ecd75d36fe23f47abfe93a80e27a5f',
      id: 'form-createProposal',
      fields: [
        {
          id: 'title_0',
          name: 'title_0',
          label: 'Title 0',
          type: 'text',
          validation: {
            required: true,
          },
          transforms: {},
          originalParameterType: 'string',
        },
        {
          id: 'description_0',
          name: 'description_0',
          label: 'Description 0',
          type: 'text',
          validation: {
            required: true,
          },
          transforms: {},
          originalParameterType: 'string',
        },
        {
          id: 'durationBlocks_0',
          name: 'durationBlocks_0',
          label: 'Duration Blocks 0',
          type: 'bigint',
          validation: {
            required: true,
          },
          transforms: {},
          originalParameterType: 'bigint',
        },
      ],
      submitButton: {
        text: 'Execute CreateProposal Form',
        loadingText: 'Processing...',
        variant: 'primary',
      },
    };
  }, []);

  // Contract schema injected by generator (loaded or imported by the user)
  // Memoized to maintain stable reference across re-renders and prevent form resets
  const contractSchema: ContractSchema = useMemo(() => {
    return {
      name: 'MyMidnightContract',
      ecosystem: 'midnight',
      address: '020036f9aa88b93ca7a0ef5b13eb44061c3a38ecd75d36fe23f47abfe93a80e27a5f',
      functions: [
        {
          id: 'createProposal',
          name: 'createProposal',
          displayName: 'CreateProposal',
          inputs: [
            {
              name: 'title_0',
              type: 'string',
            },
            {
              name: 'description_0',
              type: 'string',
            },
            {
              name: 'durationBlocks_0',
              type: 'bigint',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'castVote',
          name: 'castVote',
          displayName: 'CastVote',
          inputs: [
            {
              name: 'proposalId_0',
              type: 'bigint',
            },
            {
              name: 'choice_0',
              type: 'VoteChoice',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'closeProposal',
          name: 'closeProposal',
          displayName: 'CloseProposal',
          inputs: [
            {
              name: 'proposalId_0',
              type: 'bigint',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'getProposal',
          name: 'getProposal',
          displayName: 'GetProposal',
          inputs: [
            {
              name: 'proposalId_0',
              type: 'bigint',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'getVoteTally',
          name: 'getVoteTally',
          displayName: 'GetVoteTally',
          inputs: [
            {
              name: 'proposalId_0',
              type: 'bigint',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'getTotalProposals',
          name: 'getTotalProposals',
          displayName: 'GetTotalProposals',
          inputs: [],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
        {
          id: 'isVotingOpen',
          name: 'isVotingOpen',
          displayName: 'IsVotingOpen',
          inputs: [
            {
              name: 'proposalId_0',
              type: 'bigint',
            },
          ],
          outputs: [],
          modifiesState: true,
          type: 'function',
          stateMutability: 'nonpayable',
        },
      ],
      events: [],
      metadata: {
        enums: {
          VoteChoice: [
            {
              name: 'Yay',
              value: 0,
            },
            {
              name: 'Nay',
              value: 1,
            },
          ],
        },
      },
    };
  }, []);

  // Execution configuration selected in the builder
  // Memoized to maintain stable reference across re-renders
  const executionConfig: ExecutionConfig | undefined = useMemo(() => {
    return {
      method: 'eoa',
      allowAny: true,
    };
  }, []);

  const contractAddress = formSchema.contractAddress;

  // Debug wrapper: proxy the adapter so we can log all calls/results/errors.
  // This helps surface internal adapter/SDK error objects (e.g., proof server responses)
  // without changing the adapter implementation. The proxy is attached to
  // window.__adapterDebug for interactive inspection in the browser console.
  const debugAdapter: ContractAdapter = useMemo(() => {
    if (!adapter) return adapter;
    const handler: ProxyHandler<any> = {
      get(target, prop, receiver) {
        const orig = Reflect.get(target, prop, receiver);
        if (typeof orig === 'function') {
          return (...args: any[]) => {
            try {
              // Log call args (don't stringify blindly because of BigInt)
              // and attach a timestamp for easier trace in console output.
              console.debug(`[AdapterDebug] call ${String(prop)} @ ${new Date().toISOString()}`, args);
              const res = orig.apply(target, args);
              // If the result is a Promise, attach then/catch to log outcome.
              if (res && typeof res.then === 'function') {
                return res
                  .then((r: any) => {
                    console.debug(`[AdapterDebug] ${String(prop)} resolved`, r);
                    return r;
                  })
                  .catch((e: any) => {
                    // Log the raw error first
                    console.error(`[AdapterDebug] ${String(prop)} rejected`, e);

                    // Common places where SDKs put response details
                    try {
                      if (e && typeof e === 'object') {
                        // If axios-like: e.response.data
                        if ((e as any).response && (e as any).response.data) {
                          console.error(`[AdapterDebug] ${String(prop)} error.response.data`, (e as any).response.data);
                        }
                        if ((e as any).data) {
                          console.error(`[AdapterDebug] ${String(prop)} error.data`, (e as any).data);
                        }
                        if ((e as any).body) {
                          console.error(`[AdapterDebug] ${String(prop)} error.body`, (e as any).body);
                        }
                        if ((e as any).status) {
                          console.error(`[AdapterDebug] ${String(prop)} error.status`, (e as any).status);
                        }
                        if ((e as any).code) {
                          console.error(`[AdapterDebug] ${String(prop)} error.code`, (e as any).code);
                        }
                        // If there's a fetch/Response object, try to read the body text/json
                        const resp = (e as any).response || (e as any).rawResponse || (e as any).fetchResponse;
                        if (resp) {
                          if (typeof resp.text === 'function') {
                            resp
                              .text()
                              .then((t: string) => console.error(`[AdapterDebug] ${String(prop)} response.text():`, t))
                              .catch(() => {});
                          } else if (typeof resp.json === 'function') {
                            resp
                              .json()
                              .then((j: any) => console.error(`[AdapterDebug] ${String(prop)} response.json():`, j))
                              .catch(() => {});
                          }
                        }
                      }
                    } catch (inner) {
                      console.error('[AdapterDebug] Error while extracting error details', inner);
                    }

                    // Re-throw so original behavior is preserved
                    throw e;
                  });
              }
              console.debug(`[AdapterDebug] ${String(prop)} returned`, res);
              return res;
            } catch (e) {
              console.error(`[AdapterDebug] ${String(prop)} threw`, e);
              throw e;
            }
          };
        }
        return orig;
      },
    };

    try {
      const proxy = new Proxy(adapter as any, handler);
      // Expose for interactive debugging
      (window as any).__adapterDebug = proxy;
      return proxy as ContractAdapter;
    } catch (e) {
      // If Proxy isn't supported for some reason, fall back to original adapter
      console.warn('[AdapterDebug] Failed to create adapter proxy, using original adapter', e);
      return adapter;
    }
  }, [adapter]);

  // TODO: Enable this useEffect as a fallback?
  // If the adapter supports runtime schema loading (e.g., via Etherscan)
  // and the injected schema is missing or invalid, this could attempt to load it.
  /*
  useEffect(() => {
    setLoadError(null);
    setContractSchema(null);

    if (contractAddress) {
      adapter
        .loadContract(contractAddress)
        .then(setContractSchema)
        .catch((err: unknown) => {
          // Catch error during contract loading
          logger.error('GeneratedForm', 'Error loading contract schema:', err);
          // Create a new Error object if caught value is not already one
          const errorToSet =
            err instanceof Error ? err : new Error('Failed to load contract state');
          setLoadError(errorToSet);
          setContractSchema(null);
        });
    } else {
      setContractSchema(null);
    }
  }, [contractAddress, adapter]);
  */

  // Decide which schema to use: prioritize injected, fallback maybe later?
  const schemaToUse = contractSchema; // Sticking to injected schema for now

  const toggleWidget = () => {
    setIsWidgetVisible((prev: boolean) => !prev);
  };

  return (
    <div className="space-y-6">
      {/* Contract Action Bar - consistent with builder app */}
      {adapter.networkConfig && (
        <ContractActionBar
          networkConfig={adapter.networkConfig}
          contractAddress={contractAddress}
          onToggleContractState={toggleWidget}
          isWidgetExpanded={isWidgetVisible}
        />
      )}

      <div className="flex gap-4">
        {/* Contract State Widget on the left side - always mounted to prevent remount churn */}
        {contractAddress && (
          <div
            className={cn(
              'shrink-0 transition-all',
              isWidgetVisible ? 'md:w-80 md:mr-6' : 'md:w-0'
            )}
          >
            <div className="sticky top-4">
              <ContractStateWidget
                contractSchema={schemaToUse}
                contractAddress={contractAddress}
                adapter={adapter}
                isVisible={isWidgetVisible}
                onToggle={toggleWidget}
                error={loadError}
              />
            </div>
          </div>
        )}

        {/* Main form on the right side */}
        <div className="flex-1">
          <Card>
            <CardContent className="space-y-4">
              <TransactionForm
                schema={formSchema}
                contractSchema={contractSchema}
                adapter={debugAdapter}
                isWalletConnected={isWalletConnected}
                executionConfig={executionConfig}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
