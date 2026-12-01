import HelpDialog from './HelpDialog';
import ImposeDialog from './ImposeDialog';
import ProjectsDialog from './ProjectsDialog';

export default function Dialogs() {
  return (
    <>
      <div id="prt" />
      <ProjectsDialog />
      <ImposeDialog />
      <HelpDialog />
    </>
  );
}
