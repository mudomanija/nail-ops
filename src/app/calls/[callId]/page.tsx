import { CallIncidentDetail } from "@/components/call-incident-detail";

type CallDetailPageProps = {
  params: Promise<{ callId: string }>;
};

export default async function CallDetailPage({ params }: CallDetailPageProps) {
  const { callId } = await params;

  return <CallIncidentDetail callId={callId} />;
}
