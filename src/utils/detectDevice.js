/**
 * detectDevice.js - Utility for identifying device type
 */
export function getDeviceInfo() {
  const ua = navigator.userAgent;
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth <= 768;
  
  return {
    isMobile,
    isDesktop: !isMobile,
  };
}
