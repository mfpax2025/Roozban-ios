import Svg, { Path } from 'react-native-svg';
import { iconPaths, type IconName } from './paths';

export type { IconName };

export function Icon({ name, color, size = 18, testID }: { name: IconName; color: string; size?: number; testID?: string }) {
  return (
    <Svg testID={testID} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {iconPaths[name].map((d) => <Path key={d} d={d} />)}
    </Svg>
  );
}
