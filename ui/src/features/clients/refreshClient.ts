import type { QueryClient } from '@tanstack/react-query';
import { getClientMessagesPreviewQueryKey } from '../../api/generated/endpoints/client-messages/client-messages';
import {
  getClientsGetQueryKey,
  getClientsListQueryKey,
  getClientsListVisitsQueryKey,
} from '../../api/generated/endpoints/clients/clients';
import { getReportsClientActivityQueryKey } from '../../api/generated/endpoints/reports/reports';

// After a change to a client's memberships or visits: the client page, the clients list,
// the client activity report and the expiry reminder preview all read that state.
export const refreshClient = (queryClient: QueryClient, clientId: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: getClientsGetQueryKey(clientId) }),
    queryClient.invalidateQueries({ queryKey: getClientsListVisitsQueryKey(clientId) }),
    queryClient.invalidateQueries({ queryKey: getClientsListQueryKey() }),
    queryClient.invalidateQueries({ queryKey: getClientMessagesPreviewQueryKey(clientId) }),
    queryClient.invalidateQueries({ queryKey: getReportsClientActivityQueryKey() }),
  ]);
