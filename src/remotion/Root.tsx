import React from 'react';
import { Composition } from 'remotion';
import {
  HatiHatiDuniaComposition,
  HatiHatiDuniaProps,
} from './HatiHatiDuniaComposition';
import { ASPECT_PRESETS, createDefaultProject } from './projectSchema';
import {
  VIDEO_DURATION_IN_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from './timeline';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="HatiHatiDuniaReel"
      component={HatiHatiDuniaComposition}
      durationInFrames={VIDEO_DURATION_IN_FRAMES}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      defaultProps={{
        project: createDefaultProject(),
        showSubtitles: true,
        showSafeZone: false,
        mutedAudio: false,
      }}
      calculateMetadata={({ props }: { props: HatiHatiDuniaProps }) => {
        const project = props.project ?? createDefaultProject();
        const aspect = ASPECT_PRESETS[project.aspect] ?? ASPECT_PRESETS.reels;
        return {
          durationInFrames: project.durationInFrames,
          fps: project.fps || VIDEO_FPS,
          width: aspect.width,
          height: aspect.height,
        };
      }}
    />
  );
};
