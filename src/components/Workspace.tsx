import Canvas from './Canvas';
import {getApi} from '../store/editorStore';
import Rulers from './Rulers';

export default function Workspace() {
  return (
    <div className="sw">
      <Rulers />
      <div
        className="stage"
        id="sg"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          getApi()?.addImages(e.dataTransfer.files);
        }}
      >
        <Canvas />
      </div>
    </div>
  );
}
