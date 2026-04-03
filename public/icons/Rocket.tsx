type IconProps = {
  color?: string;
  width?: string;
  height?: string;
} & React.SVGProps<SVGSVGElement>;

const Rocket: React.FC<IconProps> = ({
 
  ...props
}) => {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <g clipPath="url(#clip0_17937_1735)">
        <path d="M48 43.425H43.425V45.72H48V43.425Z" fill="#005BBF" />
        <path d="M43.425 45.72H41.145V48H43.425V45.72Z" fill="#005BBF" />
        <path
          d="M41.145 29.715H38.85V31.995H41.145V34.29H43.425V22.86H41.145V29.715Z"
          fill="#005BBF"
        />
        <path
          d="M41.1449 43.425H36.5699V45.72H41.1449V43.425Z"
          fill="#005BBF"
        />
        <path d="M41.145 20.58H38.85V22.86H41.145V20.58Z" fill="#005BBF" />
        <path d="M36.57 41.145H31.995V43.425H36.57V41.145Z" fill="#005BBF" />
        <path
          d="M34.29 31.995H36.57V29.715H38.85V27.435H36.57V20.58H38.85V18.285H36.57V11.43H34.29V31.995Z"
          fill="#005BBF"
        />
        <path d="M31.995 45.72H29.715V48H31.995V45.72Z" fill="#005BBF" />
        <path d="M31.995 27.435H29.715V29.715H31.995V27.435Z" fill="#005BBF" />
        <path d="M31.995 22.86H29.715V25.14H31.995V22.86Z" fill="#005BBF" />
        <path d="M29.715 41.145H27.42V45.72H29.715V41.145Z" fill="#005BBF" />
        <path d="M29.7149 36.57H20.5649V38.865H29.7149V36.57Z" fill="#005BBF" />
        <path
          d="M29.715 2.28003H27.42V4.57503H29.715V2.28003Z"
          fill="#005BBF"
        />
        <path d="M27.42 0H22.86V2.28H27.42V0Z" fill="#005BBF" />
        <path
          d="M29.7149 13.71H27.4199V11.43H22.8599V13.71H25.1399V16.005H22.8599V13.71H20.5649V18.285H22.8599V20.58H27.4199V18.285H29.7149V13.71Z"
          fill="#005BBF"
        />
        <path
          d="M22.8599 41.145H20.5649V45.72H22.8599V41.145Z"
          fill="#005BBF"
        />
        <path
          d="M15.99 34.29H18.285V36.57H20.565V34.29H29.715V36.57H31.995V34.29H34.29V31.995H15.99V34.29Z"
          fill="#005BBF"
        />
        <path
          d="M22.8599 2.28003H20.5649V4.57503H22.8599V2.28003Z"
          fill="#005BBF"
        />
        <path d="M20.565 45.72H18.285V48H20.565V45.72Z" fill="#005BBF" />
        <path d="M18.285 41.145H13.71V43.425H18.285V41.145Z" fill="#005BBF" />
        <path
          d="M20.565 6.85501V4.57501H18.285V6.85501H15.99V11.43H18.285V9.15001H31.995V11.43H34.29V6.85501H31.995V4.57501H29.715V6.85501H20.565Z"
          fill="#005BBF"
        />
        <path
          d="M15.9901 11.43H13.7101V18.285H11.4301V20.58H13.7101V27.435H11.4301V29.715H13.7101V31.995H15.9901V11.43Z"
          fill="#005BBF"
        />
        <path d="M13.71 43.425H9.13501V45.72H13.71V43.425Z" fill="#005BBF" />
        <path d="M11.43 20.58H9.13501V22.86H11.43V20.58Z" fill="#005BBF" />
        <path d="M9.13498 45.72H6.85498V48H9.13498V45.72Z" fill="#005BBF" />
        <path
          d="M9.13498 22.86H6.85498V34.29H9.13498V31.995H11.43V29.715H9.13498V22.86Z"
          fill="#005BBF"
        />
        <path
          d="M6.85503 43.425H2.28003V45.72H6.85503V43.425Z"
          fill="#005BBF"
        />
        <path d="M2.28 45.72H0V48H2.28V45.72Z" fill="#005BBF" />
      </g>
      <defs>
        <clipPath id="clip0_17937_1735">
          <rect width="48" height="48" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
};

export default Rocket;
