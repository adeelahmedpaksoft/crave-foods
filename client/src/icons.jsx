const I = ({ children, size = 24, fill = 'none' }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const Menu = (p) => <I {...p}><path d="M3 8h18M3 16h18" /></I>;
export const Scooter = (p) => <I {...p}><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h5l3-8h-3M3.5 17v-4h6M3 9h6v4M16 9l2 5.500" /></I>;
export const Bag = (p) => <I {...p}><path d="M5 8h14l1 13H4L5 8Z" /><path fill="none" d="M8.500 11V7a3.500 3.500 0 0 1 7 0v4" /></I>;
export const Search = (p) => <I {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></I>;
export const Star = ({ on, ...p }) => <I {...p} fill={on ? 'currentColor' : 'none'}><path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8L12 3Z" /></I>;
export const Left = (p) => <I {...p}><path d="m15 5-7 7 7 7" /></I>;
export const Right = (p) => <I {...p}><path d="m9 5 7 7-7 7" /></I>;
export const Back = (p) => <I {...p}><path d="M20 12H4M11 5l-7 7 7 7" /></I>;
export const Close = (p) => <I {...p}><path d="M5 5l14 14M19 5 5 19" /></I>;
export const Minus = (p) => <I {...p}><path d="M6 12h12" /></I>;
export const Plus = (p) => <I {...p}><path d="M6 12h12M12 6v12" /></I>;
export const Home = (p) => <I {...p}><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3v-9Z" /></I>;
export const Food = (p) => <I {...p}><path d="M4 11a8 6 0 0 1 16 0H4ZM3 15h18M5 19h14" /></I>;
export const User = (p) => <I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 7 0 0 1 16 0" /></I>;
export const Pin = (p) => <I {...p}><path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12Z" /><circle cx="12" cy="9" r="2.500" /></I>;
export const Phone = (p) => <I {...p}><path d="M5 3h4l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z" /></I>;
export const Chat = (p) => <I {...p}><path d="M4 20l1.300-4A8.500 8.500 0 1 1 8.500 19L4 20Z" /><path d="M9 9.500c0 3 2.500 5.500 5.500 5.500l1-1.500-2-1-1 .8a5 5 0 0 1-1.800-1.800l.8-1-1-2L9 9.500Z" /></I>;
