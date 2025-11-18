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
 * Generated Transaction Form for getTotalProposals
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
      functionId: 'getTotalProposals',
      title: 'GetTotalProposals Form',
      description: 'Form for interacting with the GetTotalProposals function.',
      contractAddress: '0200e17f9341ac24e37012a0bfb476aa7dd02bd7c4b4c8f96d923702298e07e4fde9',
      id: 'form-getTotalProposals',
      fields: [],
      submitButton: {
        text: 'Execute GetTotalProposals Form',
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
      address: '0200e17f9341ac24e37012a0bfb476aa7dd02bd7c4b4c8f96d923702298e07e4fde9',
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
                adapter={adapter}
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
