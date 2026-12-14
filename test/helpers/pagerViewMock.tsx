/** Jest stand-in for react-native-pager-view: renders its pages in a View and passes props through. */
import type { ReactNode } from 'react';
import { View } from 'react-native';

export default function PagerView({ children, ...props }: { children: ReactNode }) {
  return <View {...props}>{children}</View>;
}
