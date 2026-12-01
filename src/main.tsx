import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Login from './Login'
import { AuthProvider, useAuth } from './auth'
import { EstoqueProvider } from './estoque'
import { HistoricoProvider } from './historico'
import { PermissoesProvider } from './permissoes'
import { TaxasProvider } from './taxas'
import { CadastrosProvider } from './cadastros'
import { ResiduosProvider } from './Residuos'
import { ConfiguracaoGlobalProvider } from './configuracao-global'
import './index.css'

function Portao() {
  const { usuario } = useAuth()
  return usuario ? <App /> : <Login />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfiguracaoGlobalProvider>
      <AuthProvider>
        <HistoricoProvider>
          <PermissoesProvider>
            <EstoqueProvider>
              <TaxasProvider>
                <CadastrosProvider>
                  <ResiduosProvider>
                    <Portao />
                  </ResiduosProvider>
                </CadastrosProvider>
              </TaxasProvider>
            </EstoqueProvider>
          </PermissoesProvider>
        </HistoricoProvider>
      </AuthProvider>
    </ConfiguracaoGlobalProvider>
  </React.StrictMode>,
)
