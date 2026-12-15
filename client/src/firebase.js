import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber
} from 'firebase/auth';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID
});

export const auth = getAuth(app);

let verifier = null;

export const sendOtp = async (phone) => {
  const container = document.getElementById('rc');

  if (!container) {
    throw new Error('reCAPTCHA container not found');
  }

  try {
    if (verifier) {
      verifier.clear();
      verifier = null;
    }

    container.innerHTML = '';

    verifier = new RecaptchaVerifier(auth, 'rc', {
      size: 'invisible'
    });

    await verifier.render();

    return await signInWithPhoneNumber(auth, phone, verifier);

  } catch (error) {
    if (verifier) {
      verifier.clear();
      verifier = null;
    }

    throw error;
  }
};