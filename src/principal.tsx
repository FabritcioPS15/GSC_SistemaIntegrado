import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './aplicacion/tienda';
import App from './Aplicacion.tsx';
import './estilos.css';
import { AuthProvider } from './aplicacion/proveedores/ContextoAutenticacion';
import { RolesProvider } from './aplicacion/proveedores/ContextoRoles';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <RolesProvider>
      <AuthProvider>
        <Provider store={store}>
          <App />
        </Provider>
      </AuthProvider>
    </RolesProvider>
  </BrowserRouter>
);
