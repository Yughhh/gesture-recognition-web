import { useState, useEffect } from 'react';

export default function useDeviceDetect() {
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(true);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    // Initial check
    const checkDevice = () => {
      const mobileQuery = window.matchMedia('(max-width: 768px)');
      setIsMobile(mobileQuery.matches);
      
      const portraitQuery = window.matchMedia('(orientation: portrait)');
      setIsPortrait(portraitQuery.matches);

      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    checkDevice();

    // Listeners
    window.addEventListener('resize', checkDevice);
    
    // Some mobile devices fire orientationchange instead of resize on rotation
    window.addEventListener('orientationchange', () => {
      setTimeout(checkDevice, 100); // Small delay to let browser update dimensions
    });

    return () => {
      window.removeEventListener('resize', checkDevice);
      window.removeEventListener('orientationchange', checkDevice);
    };
  }, []);

  return { isMobile, isPortrait, windowSize };
}
