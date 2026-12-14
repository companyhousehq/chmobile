import { WorkspaceProjectsScreen } from "@/features/projects/ProjectsScreen";
import { useWorkspaceId } from "@/features/workspace/useWorkspaceId";

export default function WorkspaceProjectsRoute() {
  const workspaceId = useWorkspaceId();
  return <WorkspaceProjectsScreen workspaceId={workspaceId} />;
}
