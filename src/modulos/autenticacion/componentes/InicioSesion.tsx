import { useState, useEffect, useRef } from 'react';
import { Eye, EyeOff, AlertCircle, CheckCircle2, User, Lock, ArrowRight, UserPlus, LayoutDashboard, Headphones, Package, ClipboardCheck, Car, Wrench, Truck } from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import BaseForm, { FormSection, FormField, FormInput, FormSelect, FormTextarea, FormGrid } from '../../../compartido/componentes/formularios/FormularioBase';
import Loader from '../../../compartido/componentes/interfaz/Cargador';

const loginModules = [
  { label: 'Mesa de Ayuda', description: 'Solicitudes, seguimiento y atención', icon: Headphones },
  { label: 'Inventario', description: 'Activos, equipos y suministros', icon: Package },
  { label: 'Dashboard', description: 'Indicadores y visión general', icon: LayoutDashboard },
  { label: 'Checklist', description: 'Controles operativos por sede', icon: ClipboardCheck },
  { label: 'Flota Vehicular', description: 'Vehículos y disponibilidad', icon: Car },
  { label: 'Mantenimiento', description: 'Preventivo y correctivo', icon: Wrench },
  { label: 'SUTRAN', description: 'Documentación y cumplimiento', icon: Truck },
];

export default function Login() {
  const mountedRef = useRef(true);
  const [emailOrDni, setEmailOrDni] = useState(() => localStorage.getItem('remembered_user') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem('remembered_user'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [registrationForm, setRegistrationForm] = useState({
    full_name: '',
    username: '',
    email: '',
    dni: '',
    phone: '',
    requested_role: '',
    notes: ''
  });
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState('');
  const [registrationSuccess, setRegistrationSuccess] = useState('');
  const [activeModule, setActiveModule] = useState(0);
  const [displayedModule, setDisplayedModule] = useState('');
  const [isDeletingModule, setIsDeletingModule] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const moduleLabel = loginModules[activeModule].label;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayedModule(moduleLabel);
      return;
    }

    if (isDeletingModule && displayedModule.length === 0) {
      setActiveModule((current) => (current + 1) % loginModules.length);
      setIsDeletingModule(false);
      return;
    }

    const delay = isDeletingModule ? 35 : displayedModule === moduleLabel ? 2600 : 80;
    const timeout = window.setTimeout(() => {
      if (isDeletingModule) {
        setDisplayedModule(displayedModule.slice(0, -1));
      } else if (displayedModule === moduleLabel) {
        setIsDeletingModule(true);
      } else {
        setDisplayedModule(moduleLabel.slice(0, displayedModule.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [activeModule, displayedModule, isDeletingModule]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const isEmail = emailOrDni.includes('@');
      const isNumeric = /^\d+$/.test(emailOrDni);

      let query = supabase
        .from('users')
        .select('*')
        .eq('password', password)
        .eq('status', 'active');

      if (isEmail) {
        query = query.eq('email', emailOrDni);
      } else if (isNumeric) {
        query = query.eq('dni', emailOrDni);
      } else {
        query = query.eq('username', emailOrDni);
      }

      const { data: userData, error: userError } = await query.single();

      if (!mountedRef.current) return;

      if (userError || !userData) {
        setError('Credenciales incorrectas o usuario inactivo');
        setLoading(false);
        return;
      }

      // Handle "Remember Me" for the identifier
      if (rememberMe) {
        localStorage.setItem('remembered_user', emailOrDni);
      } else {
        localStorage.removeItem('remembered_user');
      }

      login(userData, rememberMe);
    } catch {
      if (mountedRef.current) {
        setError('Error de conexión con el servidor.');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistrationLoading(true);
    setRegistrationError('');

    try {
      const { error } = await supabase
        .from('user_registration_requests')
        .insert([{
          ...registrationForm,
          status: 'pending',
          created_at: new Date().toISOString()
        }]);

      if (!mountedRef.current) return;

      if (error) throw error;

      setShowRegistrationModal(false);
      setRegistrationForm({
        full_name: '',
        username: '',
        email: '',
        dni: '',
        phone: '',
        requested_role: '',
        notes: ''
      });

      if (mountedRef.current) {
        setRegistrationSuccess('Solicitud enviada. Un administrador revisará tu registro.');
      }
    } catch (err) {
      if (mountedRef.current) {
        console.error('Error submitting registration request:', err);
        setRegistrationError('No pudimos enviar tu solicitud. Inténtalo de nuevo.');
      }
    } finally {
      if (mountedRef.current) {
        setRegistrationLoading(false);
      }
    }
  };

  const ActiveModuleIcon = loginModules[activeModule].icon;

  return (
    <div className="gsc-login relative h-screen h-[100dvh] w-full overflow-hidden bg-white font-sans">
      <style>{`
        .gsc-login-panel {
          animation: gsc-login-enter 500ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .gsc-login-form { gap: clamp(0.75rem, 2vh, 1.25rem); }
        .gsc-login-heading { margin-bottom: clamp(1rem, 3vh, 2.5rem); }
        .gsc-login-field {
          animation: gsc-login-enter 450ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .gsc-login-field:nth-child(1) { animation-delay: 100ms; }
        .gsc-login-field:nth-child(2) { animation-delay: 160ms; }
        .gsc-login-input {
          min-height: clamp(2.75rem, 7.5vh, 3.5rem);
          transition: border-color 200ms ease, background-color 200ms ease, box-shadow 200ms ease;
        }
        .gsc-login-input::-ms-reveal,
        .gsc-login-input::-ms-clear { display: none; }
        .gsc-login-input::-webkit-credentials-auto-fill-button,
        .gsc-login-input::-webkit-contacts-auto-fill-button {
          visibility: hidden;
          display: none !important;
          pointer-events: none;
        }
        .gsc-login-submit {
          min-height: clamp(2.75rem, 7.5vh, 3.5rem);
          transition: background-color 200ms ease, box-shadow 200ms ease, transform 200ms ease, opacity 200ms ease;
        }
        .gsc-login-submit svg { transition: transform 200ms ease; }
        .gsc-login-submit:hover:not(:disabled) { transform: translateY(-2px); }
        .gsc-login-submit:active:not(:disabled) { transform: translateY(0) scale(0.98); }
        .gsc-login-submit:hover:not(:disabled) svg:last-child { transform: translateX(3px); }
        .gsc-login-password-toggle { transition: color 200ms ease, background-color 200ms ease, transform 200ms ease; }
        .gsc-login-password-toggle:hover { transform: translateY(-50%) scale(1.08); }
        .gsc-login-register {
          margin-top: clamp(1rem, 3vh, 2rem);
          animation: gsc-login-enter 450ms cubic-bezier(0.22, 1, 0.36, 1) 220ms both;
        }
        .gsc-login-register button,
        .gsc-login-error { transition: border-color 200ms ease, background-color 200ms ease, box-shadow 200ms ease, transform 200ms ease; }
        .gsc-login-register button:hover { transform: translateY(-1px); }
        .gsc-login-error { animation: gsc-login-error 350ms ease both; }
        .gsc-login-success { animation: gsc-login-enter 400ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .gsc-login-ambient { animation: gsc-login-float 14s ease-in-out infinite alternate; }
        .gsc-login-ambient-delayed { animation-delay: -7s; }
        .gsc-login-brand-content { animation: gsc-login-enter 650ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .gsc-login-modules { margin-top: clamp(1.5rem, 4vh, 2.5rem); }
        .gsc-login-module-icon { animation: gsc-module-icon-in 450ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .gsc-login-module-copy { animation: gsc-module-copy-in 350ms ease both; }
        .gsc-login-type-cursor {
          display: inline-block;
          width: 2px;
          height: 1.1em;
          margin-left: 3px;
          border-radius: 1px;
          background: #fbca04;
          vertical-align: -0.12em;
          animation: gsc-type-cursor 900ms steps(2, start) infinite;
        }
        .gsc-login-module-progress span {
          height: 2px;
          flex: 1;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          transition: background-color 350ms ease;
        }
        .gsc-login-module-progress span.is-active { background: #ff8c00; }
        .gsc-login-brand-pattern {
          background-image:
            linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
          background-size: 54px 54px;
          -webkit-mask-image: radial-gradient(circle at 50% 42%, #000 0%, transparent 72%);
          mask-image: radial-gradient(circle at 50% 42%, #000 0%, transparent 72%);
        }
        .gsc-login::selection { background: #ff8c00; color: #000; }
        @keyframes gsc-module-icon-in {
          from { opacity: 0; transform: rotate(-12deg) scale(0.75); }
          to { opacity: 1; transform: rotate(0) scale(1); }
        }
        @keyframes gsc-module-copy-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes gsc-type-cursor {
          50% { opacity: 0; }
        }
        @keyframes gsc-login-enter {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes gsc-login-error {
          from { opacity: 0; transform: translateY(-4px); }
          60% { transform: translateX(3px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes gsc-login-float {
          from { transform: translate3d(0, 0, 0) scale(1); }
          to { transform: translate3d(4%, 3%, 0) scale(1.08); }
        }
        @media (min-width: 1024px) and (max-height: 700px) {
          .gsc-login-brand-content img { height: clamp(6rem, 22vh, 10rem); margin-bottom: 1.25rem; }
          .gsc-login-brand-description { margin-top: 0.75rem; }
          .gsc-login-modules { margin-top: 1.5rem; }
        }
        @media (min-width: 1024px) and (max-height: 520px) {
          .gsc-login-brand-content img { height: 5.5rem; margin-bottom: 1rem; }
          .gsc-login-brand-description,
          .gsc-login-module-description { display: none; }
          .gsc-login-modules { margin-top: 1rem; }
        }
        @media (max-height: 700px) {
          .gsc-login-heading { margin-bottom: 0.9rem; }
          .gsc-login-form { gap: 0.7rem; }
          .gsc-login-register { margin-top: 0.9rem; }
        }
        @media (max-height: 650px) {
          .gsc-login-panel { padding: 1rem; }
          .gsc-login-mobile-brand img { max-height: 3rem; }
          .gsc-login-register button { padding-top: 0.75rem; padding-bottom: 0.75rem; }
          .gsc-login-error { padding: 0.625rem 0.875rem; }
        }
        @media (max-height: 600px) {
          .gsc-login-panel { padding: 0.75rem; }
          .gsc-login-heading h2 { font-size: 1.5rem; line-height: 1.25; }
          .gsc-login-subtitle { display: none; }
          .gsc-login-form { gap: 0.55rem; }
          .gsc-login-register { margin-top: 0.7rem; }
          .gsc-login-error { padding: 0.5rem 0.75rem; font-size: 11px; }
        }
        @media (max-height: 520px) {
          .gsc-login-panel { padding: 0.625rem; }
          .gsc-login-mobile-brand { display: none; }
          .gsc-login-heading { margin-bottom: 0.5rem; }
          .gsc-login-heading h2 { font-size: 1.5rem; line-height: 1.2; }
          .gsc-login-subtitle { display: none; }
          .gsc-login-form { gap: 0.4rem; }
          .gsc-login-field label { margin-bottom: 0.25rem; }
          .gsc-login-input,
          .gsc-login-submit { min-height: 2.5rem; padding-top: 0.5rem; padding-bottom: 0.5rem; }
          .gsc-login-register { margin-top: 0.5rem; }
          .gsc-login-register button { padding-top: 0.625rem; padding-bottom: 0.625rem; }
          .gsc-login-error { padding: 0.5rem 0.75rem; font-size: 11px; }
        }
        @media (max-height: 360px) {
          .gsc-login-panel { padding: 0.5rem; }
          .gsc-login-heading { margin-bottom: 0.35rem; }
          .gsc-login-heading h2 { font-size: 1.25rem; }
          .gsc-login-form { gap: 0.3rem; }
          .gsc-login-field label { font-size: 10px; line-height: 1.2; margin-bottom: 0.125rem; }
          .gsc-login-input,
          .gsc-login-submit { min-height: 2.25rem; padding-top: 0.375rem; padding-bottom: 0.375rem; }
          .gsc-login-register { margin-top: 0.35rem; }
          .gsc-login-register button { padding-top: 0.5rem; padding-bottom: 0.5rem; }
          .gsc-login-error { padding: 0.375rem 0.625rem; font-size: 10px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .gsc-login *, .gsc-login *::before, .gsc-login *::after {
            animation-duration: 0.01ms !important;
            animation-delay: 0ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="gsc-login-ambient pointer-events-none absolute -left-[12%] -top-[12%] h-[45%] w-[45%] rounded-full bg-[#ff8c00]/[0.12] blur-[130px]" />
      <div className="gsc-login-ambient gsc-login-ambient-delayed pointer-events-none absolute -bottom-[12%] -right-[12%] h-[45%] w-[45%] rounded-full bg-[#fbca04]/[0.10] blur-[130px]" />

      <div className="relative flex h-full w-full flex-col overflow-hidden lg:grid lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-black p-12 lg:flex lg:flex-col lg:justify-center xl:p-16">
          <div className="gsc-login-brand-pattern pointer-events-none absolute inset-0" />
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-0 top-0 h-full w-full bg-[radial-gradient(circle_at_25%_15%,rgba(255,140,0,0.20)_0%,transparent_55%)]" />
            <div className="absolute bottom-0 right-0 h-full w-full bg-[radial-gradient(circle_at_85%_85%,rgba(251,202,4,0.09)_0%,transparent_55%)]" />
          </div>

          <div className="absolute left-12 right-12 top-10 z-10 flex items-center gap-2" aria-hidden="true">
            <span className="h-px flex-1 bg-white/10" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff8c00]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#fbca04]" />
          </div>

          <div className="gsc-login-brand-content relative z-10 flex flex-col items-center justify-center">
            <img
              src="/logo-en-blanco.png"
              alt="GSC Logistics"
              className="mb-8 h-[clamp(7rem,28vh,15rem)] w-[80%] object-contain"
            />

            <h2 className="text-center text-[clamp(2rem,4vw,3rem)] font-medium leading-tight tracking-tight text-white">
              Sistema <span className="text-[#ff8c00]">Integrado</span>
            </h2>

            <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-0.5 w-10 rounded-full bg-[#ff8c00]" />
              <span className="h-0.5 w-4 rounded-full bg-[#fbca04]" />
            </div>

            <p className="gsc-login-brand-description mx-auto mt-4 max-w-md text-center text-[clamp(0.95rem,1.5vw,1.125rem)] font-normal text-neutral-400">
              Solución tecnológica para la gestión integral de activos y operaciones. Eficiencia, control y excelencia operativa.
            </p>

            <div className="gsc-login-modules w-full max-w-md" aria-label="Módulos disponibles en el sistema">
              <p className="mb-2.5 text-center text-[10px] font-medium uppercase tracking-[0.3em] text-neutral-500">Acceso a</p>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 shadow-[0_18px_45px_-25px_rgba(0,0,0,0.9)] backdrop-blur-sm">
                <div aria-hidden="true">
                  <div className="flex items-center gap-3.5">
                    <div key={`icon-${activeModule}`} className="gsc-login-module-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ff8c00]/30 bg-[#ff8c00]/10 text-[#ff8c00]">
                      <ActiveModuleIcon size={21} strokeWidth={1.7} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-h-6 items-center text-[clamp(1rem,1.6vw,1.2rem)] font-medium tracking-tight text-white">
                        <span className="truncate">{displayedModule}</span>
                        <span className="gsc-login-type-cursor" />
                      </div>
                      <p key={`description-${activeModule}`} className="gsc-login-module-description mt-0.5 truncate text-[11px] font-normal text-neutral-400">
                        {loginModules[activeModule].description}
                      </p>
                    </div>
                    <span className="shrink-0 self-start pt-1 text-[10px] font-normal tabular-nums tracking-widest text-neutral-500">
                      {String(activeModule + 1).padStart(2, '0')} / {String(loginModules.length).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="gsc-login-module-progress mt-3 flex gap-1.5">
                    {loginModules.map((module, index) => (
                      <span key={module.label} className={index === activeModule ? 'is-active' : ''} />
                    ))}
                  </div>
                </div>
                <span className="sr-only">Mesa de Ayuda, Inventario, Dashboard, Checklist, Flota Vehicular, Mantenimiento y SUTRAN.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col lg:h-full lg:justify-center lg:p-8 xl:p-16">
          <div className="gsc-login-mobile-brand flex shrink-0 items-center justify-center rounded-b-[2rem] bg-black px-5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] lg:hidden">
            <img
              src="/logo-en-blanco.png"
              alt="GSC Logistics"
              className="h-[clamp(3rem,10vh,4.5rem)] max-w-[70%] object-contain"
            />
          </div>

          <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-center px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-8 lg:w-full lg:max-w-lg lg:flex-none lg:px-0 lg:pb-0 lg:pt-0">
            <div className="gsc-login-panel relative overflow-hidden rounded-[1.75rem] border border-neutral-200 bg-white p-5 shadow-[0_24px_70px_-32px_rgba(0,0,0,0.22)] sm:p-7 lg:p-8">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff8c00] via-[#ff8c00] to-[#fbca04]" aria-hidden="true" />
              <div className="gsc-login-heading text-center lg:text-left">
                <h2 className="text-[clamp(1.65rem,5vh,1.875rem)] font-medium tracking-tight text-black">Bienvenido</h2>
                <p className="gsc-login-subtitle mt-2 text-[clamp(0.75rem,2.2vh,0.875rem)] font-normal text-neutral-500">
                  Ingresa tus credenciales para continuar.
                </p>
              </div>

              {registrationSuccess && (
                <div role="status" className="gsc-login-success mb-4 flex items-start gap-3 rounded-2xl border border-[#fbca04]/60 bg-[#fbca04]/10 px-4 py-3 text-black">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#ff8c00]" />
                  <p className="text-xs font-normal leading-relaxed">{registrationSuccess}</p>
                </div>
              )}

              <form onSubmit={handleLogin} className="gsc-login-form flex flex-col">
                <div className="group gsc-login-field min-w-0">
                  <label htmlFor="login-identifier" className="sr-only">Correo, DNI o usuario</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-neutral-400 transition-colors duration-200 group-focus-within:text-[#ff8c00]">
                      <User size={18} />
                    </div>
                    <input
                      id="login-identifier"
                      type="text"
                      name="username"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      value={emailOrDni}
                      onChange={(e) => setEmailOrDni(e.target.value)}
                      className="gsc-login-input w-full min-w-0 rounded-2xl border border-neutral-300 bg-white py-3 pl-12 pr-4 font-normal text-black outline-none caret-[#ff8c00] placeholder:text-neutral-400 hover:border-neutral-400 focus:border-[#ff8c00] focus:ring-4 focus:ring-[#ff8c00]/15"
                      placeholder="Correo, DNI o usuario"
                    />
                  </div>
                </div>

                <div className="group gsc-login-field min-w-0">
                  <label htmlFor="login-password" className="sr-only">Contraseña</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-neutral-400 transition-colors duration-200 group-focus-within:text-[#ff8c00]">
                      <Lock size={18} />
                    </div>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="gsc-login-input w-full min-w-0 rounded-2xl border border-neutral-300 bg-white py-3 pl-12 pr-12 font-normal text-black outline-none caret-[#ff8c00] placeholder:text-neutral-400 hover:border-neutral-400 focus:border-[#ff8c00] focus:ring-4 focus:ring-[#ff8c00]/15"
                      placeholder="Tu contraseña"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setShowPassword(!showPassword)}
                      className="gsc-login-password-toggle absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-[#ff8c00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8c00]/30"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 px-1">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-neutral-300 accent-[#ff8c00] transition-colors duration-200 focus:ring-[#ff8c00]/25"
                    />
                    <span className="text-xs font-normal text-neutral-600 transition-colors duration-200 group-hover:text-black">Recordarme</span>
                  </label>
                  <button
                    type="button"
                    className="rounded text-xs font-medium text-neutral-600 transition-colors duration-200 hover:text-[#ff8c00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8c00]/30"
                  >
                    ¿Olvidaste tu clave?
                  </button>
                </div>

                {error && (
                  <div role="alert" className="gsc-login-error flex items-center gap-3 rounded-2xl border border-[#ff8c00]/30 bg-[#ff8c00]/[0.06] px-4 py-3 text-black">
                    <AlertCircle size={18} className="shrink-0 text-[#ff8c00]" />
                    <p className="text-xs font-normal">{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="gsc-login-submit flex w-full items-center justify-center gap-3 rounded-2xl bg-[#ff8c00] py-3 text-sm font-medium uppercase tracking-[0.18em] text-black shadow-xl shadow-[#ff8c00]/25 hover:bg-[#e67e00] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ff8c00]/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <Loader size={20} color1="rgba(0,0,0,0.18)" color2="#000000" />
                  ) : (
                    <>
                      Ingresar Sistema
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              <div className="gsc-login-register flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setRegistrationSuccess('');
                    setRegistrationError('');
                    setShowRegistrationModal(true);
                  }}
                  className="group flex items-center justify-center gap-1.5 rounded py-1 text-xs text-neutral-500 transition-colors hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8c00]/30"
                >
                  <UserPlus size={14} className="text-neutral-400 transition-colors group-hover:text-[#ff8c00]" />
                  <span>¿No tienes cuenta?</span>
                  <span className="font-medium text-black underline-offset-4 transition-colors group-hover:text-[#ff8c00] group-hover:underline">Solicitar registro</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Request Modal */}
      {showRegistrationModal && (
        <BaseForm
          title="Solicitar Registro"
          subtitle="Completa tus datos para solicitar acceso al sistema"
          onClose={() => { if (mountedRef.current) { setRegistrationError(''); setShowRegistrationModal(false); } }}
          onSubmit={handleRegistrationSubmit}
          loading={registrationLoading}
          error={registrationError}
          maxWidth="2xl"
          accent="orange"
          submitLabel="Enviar Solicitud"
          icon={<UserPlus size={18} className="text-white" />}
        >
          <FormSection title="Datos del Solicitante" color="orange">
            <FormGrid columns={2}>
              <FormField label="Nombre Completo" required className="sm:col-span-2">
                <FormInput
                  type="text"
                  required
                  autoComplete="name"
                  value={registrationForm.full_name}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, full_name: e.target.value }); }}
                  placeholder="Juan Pérez"
                />
              </FormField>

              <FormField label="Nombre de Usuario">
                <FormInput
                  type="text"
                  autoComplete="username"
                  value={registrationForm.username}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, username: e.target.value.toLowerCase().replace(/\s/g, '_') }); }}
                  placeholder="ej: juan_perez"
                />
              </FormField>

              <FormField label="Email" required>
                <FormInput
                  type="email"
                  required
                  autoComplete="email"
                  value={registrationForm.email}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, email: e.target.value }); }}
                  placeholder="email@ejemplo.com"
                />
              </FormField>

              <FormField label="DNI" required>
                <FormInput
                  type="text"
                  required
                  inputMode="numeric"
                  value={registrationForm.dni}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, dni: e.target.value }); }}
                  placeholder="12345678"
                />
              </FormField>

              <FormField label="Teléfono">
                <FormInput
                  type="tel"
                  autoComplete="tel"
                  value={registrationForm.phone}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, phone: e.target.value }); }}
                  placeholder="987654321"
                />
              </FormField>

              <FormField label="Rol Solicitado" required className="sm:col-span-2">
                <FormSelect
                  required
                  value={registrationForm.requested_role}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, requested_role: e.target.value }); }}
                >
                  <option value="">Seleccionar rol</option>
                  <option value="administradores">Administrador</option>
                  <option value="supervisores">Supervisor</option>
                  <option value="area_legal">Área Legal</option>
                  <option value="area_contable">Área Contable</option>
                  <option value="sistemas">Sistemas</option>
                  <option value="gerencia">Gerencia</option>
                  <option value="personalizado">Personalizado</option>
                </FormSelect>
              </FormField>

              <FormField label="Notas Adicionales" className="sm:col-span-2">
                <FormTextarea
                  value={registrationForm.notes}
                  onChange={(e) => { if (mountedRef.current) setRegistrationForm({ ...registrationForm, notes: e.target.value }); }}
                  placeholder="Información adicional (opcional)"
                  rows={2}
                />
              </FormField>
            </FormGrid>
          </FormSection>
        </BaseForm>
      )}
    </div>
  );
}
