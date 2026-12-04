import { useLocalSearchParams } from 'expo-router';
import ClientDiaryReviewScreen from '../../../../../screens/admin/ClientDiaryReviewScreen';

export default function ClientDiaryReviewRoute() {
  const { clientId, sessionId } = useLocalSearchParams();

  return (
    <ClientDiaryReviewScreen
      clientId={Array.isArray(clientId) ? clientId[0] : clientId}
      sessionId={Array.isArray(sessionId) ? sessionId[0] : sessionId}
    />
  );
}
