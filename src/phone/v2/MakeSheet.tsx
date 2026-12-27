import React from 'react';
import { Button, IconTile, List, Pill, Row, Section, Sheet } from '../ui/blocks';
import { go, type PlanInfo } from './shared';

/**
 * Make a reel (B2), opened from ⊕. Every row starts exactly what the matching old Home card started.
 * "More ways" keeps Talk + clips and Voice-over + clips reachable until Phase 4 folds them into Upload.
 */
type Props = {
  faceAccount?: string; stick: boolean; plan?: PlanInfo; disabled: boolean; onClose: () => void;
  /** Set for an account that has miniature characters (owner only). */
  onMiniature?: () => void;
  onUpload: () => void; onUploadWithClips: () => void; onNarration: () => void;
  /** Off on a page without the tab bar (the finished reel): the sheet sits at the bottom. */
  aboveTabs?: boolean;
};

export function MakeSheet({ faceAccount, stick, plan, disabled, onClose, onUpload, onUploadWithClips, onNarration, onMiniature, aboveTabs = true }: Props) {
  const myFace = faceAccount ? `/?mode=stick-reel&start=myface:${encodeURIComponent(faceAccount)}` : '';
  // Starting a reel: upload pickers must open inside the tap, so the sheet closes after.
  const start = (run: () => void) => disabled ? undefined : () => { run(); onClose(); };
  const rows = <>
    {faceAccount && <Row className="ui-row-wrap" lead={<IconTile name="sparkle" />} title="Write it with AI" sub="Give a topic. Your face and voice present it." pill={<Pill status="tag">Most used</Pill>} href={disabled ? undefined : myFace} onClick={disabled ? undefined : onClose} />}
    <Row className="ui-row-wrap" lead={<IconTile name="camera" />} title="Record myself" sub="Teleprompter on your phone camera." onClick={start(() => go('record'))} />
    <Row className="ui-row-wrap" lead={<IconTile name="upload" />} title="Upload a video" sub="A video you already shot." onClick={start(onUpload)} />
    {stick && <Row className="ui-row-wrap" lead={<IconTile name="stick" />} title="Stick-figure reel" sub="No camera. A cartoon acts it out." href={disabled ? undefined : '/?mode=stick-reel&start=ai'} onClick={disabled ? undefined : onClose} />}
    {onMiniature && <Row className="ui-row-wrap" lead={<IconTile name="user" />} title="Miniature story" sub="The doctor as a small figure, with a cartoon friend." onClick={start(onMiniature)} />}
  </>;
  return <Sheet title="Make a reel" aboveTabs={aboveTabs} onClose={onClose}>
    {disabled && <p className="ui-sheet-help">You've made all your reels for this month. New reels open on the 1st.</p>}
    <List>{rows}</List>
    <Section title="MORE WAYS">
      <List>
        <Row className="ui-row-wrap" lead={<IconTile name="clips" />} title="Talk + your own clips" sub="Your talking video plus treatment clips, events, screen recordings or photos." onClick={start(onUploadWithClips)} />
        <Row className="ui-row-wrap" lead={<IconTile name="mic" />} title="Voice-over + clips" sub="Your voice (no face) plus any clips, edited to your voice." onClick={start(onNarration)} />
      </List>
    </Section>
    {(plan || faceAccount) && <Section title="OR START FROM">
      <List>
        {plan && <Row className="ui-row-wrap" lead={<IconTile name="doc" />} title="Your plan" sub={plan.next?.n ? `Reel ${plan.next.n} is next` : plan.next ? 'Pick the next topic' : 'Every planned reel is done'} href={`#plan-${encodeURIComponent(plan.account)}`} onClick={onClose} />}
        {faceAccount && <Row className="ui-row-wrap" lead={<IconTile name="link" />} title="A reel you liked" sub="Paste an Instagram or YouTube link" href={disabled ? undefined : myFace} onClick={disabled ? undefined : onClose} />}
      </List>
    </Section>}
    {disabled && <Button href="#profile" onClick={onClose}>See this month's reels</Button>}
  </Sheet>;
}
