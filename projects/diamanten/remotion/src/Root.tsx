import React from 'react';
import {Composition} from 'remotion';
import {Testszene, TOTAL} from './Testszene';

export const RemotionRoot: React.FC = () => (
	<Composition id="Testszene" component={Testszene} durationInFrames={TOTAL} fps={25} width={1920} height={1080} />
);
