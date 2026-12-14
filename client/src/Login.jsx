import { useState } from 'react';
import { api } from './api.js';
import { sendOtp } from './firebase.js';

export default function Login({ onLogin }) {
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [conf, setConf] = useState(null);
  const [err, setErr] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const isCustomer = role === 'customer';

  const sendEmailOtp = async () => {
    setErr('');
    setMessage('');

    if (!name.trim() || !email.trim()) {
      setErr('Enter your name and email.');
      return;
    }

    setBusy(true);

    try {
      const result = await api('/auth/email/send', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase()
        }
      });

      setSent(true);
      setMessage(result.message || 'OTP sent successfully!');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const sendPhoneOtp = async () => {
    setErr('');
    setMessage('');

    const digits = phone.replace(/\D/g, '');

    if (!name.trim()) {
      setErr('Enter your name.');
      return;
    }

    if (!/^\d{10}$/.test(digits)) {
      setErr('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setBusy(true);

    try {
      const confirmation = await sendOtp('+91' + digits);

      setConf(confirmation);
      setSent(true);
      setMessage('OTP sent to your mobile number.');
    } catch (e) {
      setErr(e.message || 'Unable to send mobile OTP.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setErr('');
    setMessage('');

    if (!/^\d{6}$/.test(code)) {
      setErr('Enter your 6-digit OTP.');
      return;
    }

    setBusy(true);

    try {
      let result;

      if (isCustomer) {
        result = await api('/auth/email/verify', {
          method: 'POST',
          body: {
            email: email.trim().toLowerCase(),
            otp: code,
            name: name.trim()
          }
        });
      } else {
        if (!conf) {
          throw new Error('Please request a new OTP.');
        }

        const credential = await conf.confirm(code);
        const idToken = await credential.user.getIdToken();

        result = await api('/auth/firebase', {
          method: 'POST',
          body: {
            idToken,
            name: name.trim()
          }
        });

        if (result.user.role !== role) {
          throw new Error(
            'This mobile number is not registered for this account type. Check OWNER_PHONES and PARTNER_PHONES.'
          );
        }
      }

      localStorage.setItem('qb_token', result.token);
      localStorage.setItem('qb_user', JSON.stringify(result.user));

      onLogin(result.user);

    } catch (e) {
      setErr(e.message || 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const changeRole = nextRole => {
    setRole(nextRole);
    setSent(false);
    setCode('');
    setConf(null);
    setErr('');
    setMessage('');
  };

  const resetLogin = () => {
    setSent(false);
    setCode('');
    setConf(null);
    setErr('');
    setMessage('');
  };

  return (
    <div className="qb-page">

      <div className="qb-overlay"></div>

      <section className="qb-left">
        <div className="qb-brand">

          <div className="qb-label">
            ✦ THE ART OF GREAT FOOD
          </div>

          <h1>
            Quick<span>Bite.</span>
          </h1>

          <div className="qb-line"></div>

          <h2>
            Cravings Deserve<br />
            Something <span>Extraordinary.</span>
          </h2>

          <p>
            Discover delicious moments, freshly prepared
            and delivered straight to your doorstep.
          </p>

          <div className="qb-small">
            FRESH FOOD &nbsp; · &nbsp; FAST DELIVERY
          </div>

          <div className="qb-bottom-text">
            MADE WITH LOVE. SERVED WITH PASSION.
          </div>

        </div>
      </section>

      <section className="qb-right">

        <div className="qb-card">

          <div className="qb-card-top">
            <span className="qb-card-symbol">✦</span>
            <span>QUICKBITE EXCLUSIVE</span>
          </div>

          <div className="qb-icon">🍔</div>

          <div className="qb-kicker">
            WELCOME TO
          </div>

          <h1>QuickBite</h1>
          <h2>Premium</h2>

          <p className="qb-subtitle">
            Good food. Great mood.
            <br />
            Sign in to continue your experience.
          </p>

          <div className="qb-form-line"></div>

          {!sent && (
            <>
              <label className="qb-input-label">
                SELECT ACCOUNT TYPE
              </label>

              <div style={{
                display: 'flex',
                gap: '7px',
                marginBottom: '18px',
                flexWrap: 'wrap'
              }}>
                {[
                  ['customer', 'Customer'],
                  ['owner', 'Owner'],
                  ['partner', 'Partner']
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => changeRole(value)}
                    style={{
                      flex: '1',
                      padding: '11px 5px',
                      borderRadius: '8px',
                      border: role === value
                        ? '2px solid #d9a94e'
                        : '1px solid #777',
                      background: role === value
                        ? '#d9a94e'
                        : 'transparent',
                      color: role === value ? '#100d0a' : 'inherit',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="stack">

            {!sent ? (
              <>
                <label className="qb-input-label">
                  YOUR NAME
                </label>

                <input
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />

                {isCustomer ? (
                  <>
                    <label className="qb-input-label">
                      EMAIL ADDRESS
                    </label>

                    <input
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                    />

                    <button
                      className="btn"
                      disabled={busy}
                      onClick={sendEmailOtp}
                    >
                      {busy ? 'SENDING...' : 'SEND EMAIL OTP →'}
                    </button>
                  </>
                ) : (
                  <>
                    <label className="qb-input-label">
                      MOBILE NUMBER
                    </label>

                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number"
                      value={phone}
                      onChange={e =>
                        setPhone(
                          e.target.value.replace(/\D/g, '').slice(0, 10)
                        )
                      }
                    />

                    <button
                      className="btn"
                      disabled={busy}
                      onClick={sendPhoneOtp}
                    >
                      {busy ? 'SENDING...' : 'SEND MOBILE OTP →'}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <label className="qb-input-label">
                  ENTER YOUR OTP
                </label>

                <p className="qb-subtitle">
                  {isCustomer
                    ? `OTP sent to ${email}`
                    : `OTP sent to +91 ${phone}`}
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={code}
                  onChange={e =>
                    setCode(
                      e.target.value.replace(/\D/g, '').slice(0, 6)
                    )
                  }
                />

                <button
                  className="btn"
                  disabled={busy}
                  onClick={verify}
                >
                  {busy ? 'VERIFYING...' : 'VERIFY & CONTINUE →'}
                </button>

                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={isCustomer ? sendEmailOtp : sendPhoneOtp}
                >
                  RESEND OTP
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={resetLogin}
                >
                  Change details
                </button>
              </>
            )}

            {message && (
              <small style={{ color: 'green' }}>
                {message}
              </small>
            )}

            {err && (
              <small className="qb-error">
                ⚠ {err}
              </small>
            )}

          </div>

          <div id="rc"></div>

          <div className="qb-footer">
            <span>✦</span> SECURE QUICKBITE LOGIN
          </div>

        </div>

      </section>

    </div>
  );
}