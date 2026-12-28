import type { SVGProps } from 'react';

const SvgLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={20} height={20} viewBox="0 0 40 40" {...props}>
    <path
      d="M3 15c5-6 9-6 14.5-1S30 18 37 11"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M7 25h26"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      opacity=".6"
    />
    <path
      d="M13 33.5h14"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      opacity=".35"
    />
  </svg>
);
export default SvgLogo;
