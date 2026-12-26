import Shdr01 from '@/components/ui/shdr-01';
import Shdr02 from '@/components/ui/shdr-02';
import Shdr11 from '@/components/ui/shdr-11';
import Shdr21 from '@/components/ui/shdr-21';
import Shdr28 from '@/components/ui/shdr-28';
import Shdr31 from '@/components/ui/shdr-31';

const ORB_MAP = {
  'shdr-01': Shdr01,
  'shdr-02': Shdr02,
  'shdr-11': Shdr11,
  'shdr-21': Shdr21,
  'shdr-28': Shdr28,
  'shdr-31': Shdr31,
};

export function MentorOrb({ orbKey, size = 260, state = 'idle', volumes, ariaLabel }) {
  const OrbComponent = ORB_MAP[orbKey] || Shdr01;
  return (
    <OrbComponent
      key={orbKey}
      size="100%"
      style={{ width: '100%', height: '100%', maxWidth: size, maxHeight: size }}
      state={state}
      volumes={volumes}
      wrapper="glass"
      ariaLabel={ariaLabel}
    />
  );
}
