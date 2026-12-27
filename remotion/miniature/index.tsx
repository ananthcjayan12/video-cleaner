import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Miniature } from './Miniature';
import type { MiniatureProps } from './types';

const empty: MiniatureProps = { duration: 1, base: '', cutouts: {}, shots: [], captions: [], levels: [] };
registerRoot(() => (
  <Composition id="Miniature" component={Miniature} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={empty}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.ceil(props.duration * 30)) })} />
));
