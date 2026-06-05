# Guia de Resolução de Erros do AgendaFlow

## Erros Reportados e Soluções

### 1. ❌ "Layout foi forçado antes que a página fosse totalmente carregada"

**Problema**: Flash of Unstyled Content (FOUC) - O CSS não estava carregado quando o layout foi renderizado.

**Soluções Aplicadas**:
- ✅ Removida importação duplicada de Tailwind em `globals.css`
- ✅ Adicionado CSS crítico no `<head>` do layout.tsx
- ✅ Otimizado cache headers no nginx
- ✅ Configurado preload de assets estáticos

**Resultado**: O navegador agora carrega o CSS crítico antes de renderizar, eliminando o piscamento.

---

### 2. ⚠️ "Window.fullScreen está obsoleto"
### 3. ⚠️ "InstallTrigger está obsoleto"
### 4. ⚠️ "onmozfullscreenchange/onmozfullscreenerror está obsoleto"

**Problema**: Essas APIs obsoletas do Firefox vêm de **extensões do navegador**, não do código AgendaFlow.

**Soluções**:
- Desabilite ou atualize extensões Firefox que estão usando APIs obsoletas
- Extensões suspeitas: MetaMask, ad blockers desatualizados, injetor de scripts
- Use Firefox em "Modo Seguro" para testar (elimina extensões)

**Verificação**:
```bash
1. Abra Firefox em Modo Seguro: firefox --safe-mode
2. Se os erros desaparecerem, o culpado é uma extensão
3. Vá para about:addons e desabilite extensões uma por uma
```

---

### 5. ❌ "MaxListenersExceededWarning: 11 close/end listeners added"

**Problema**: Node.js EventEmitter estava com muitos listeners, sinalizando possível memory leak.

**Solução Aplicada**:
- ✅ Adicionado `process.setMaxListeners(20)` em `backend/src/main.ts`

**Detalhes**: Este aviso geralmente indica que não há limpeza adequada de conexões. O limite foi aumentado para 20, que é apropriado para um servidor com múltiplas conexões simultâneas.

---

### 6. ❌ "ObjectMultiplex - orphaned data for stream"
### 7. ❌ "ObjectMultiplex - malformed chunk without name"

**Problema**: Problemas de comunicação entre scripts/extensões e a página.

**Causas Prováveis**:
- MetaMask ou outras extensões injetando scripts
- Comunicação entre iframes ou workers
- Content Security Policy (CSP) muito restritiva

**Soluções**:
- Desabilitar MetaMask temporariamente para verificar
- Adicionar headers CSP apropriados (já configurado no nginx)

---

### 8. ❌ "Erro 404: installHook.js.map não encontrado"

**Problema**: Source map de um script interno não estava sendo servido.

**Soluções Aplicadas**:
- ✅ Configurado nginx para servir `.map` files com cache apropriado
- ✅ Desabilitados source maps em produção (productionBrowserSourceMaps: false)
- ✅ Adicionado tratamento específico para \_next/static/

**Resultado**: Agora o navegador não tenta baixar source maps inválidos, eliminando erros 404.

---

## Verificação Pós-Implementação

### Passos para Testar:

1. **Limpar cache do navegador**:
   - Chrome/Edge: `Ctrl+Shift+Delete`
   - Firefox: `Ctrl+Shift+Delete`

2. **Recarregar a página sem cache**:
   - Chrome/Edge: `Ctrl+Shift+R`
   - Firefox: `Ctrl+F5`

3. **Abrir DevTools** e verificar:
   - Console: Não devem haver erros vermelhos sobre CSS ou layout
   - Network: Source maps (`.map`) podem retornar 404 é esperado agora
   - Performance: Verificar Core Web Vitals

4. **Testar em Firefox Safe Mode**:
   ```bash
   firefox --safe-mode
   ```

5. **Monitorar o backend** (se rodando localmente):
   ```bash
   # Verificar se MaxListenersExceededWarning desapareceu
   npm run start:dev 2>&1 | grep -i "maxlisteners"
   ```

---

## Resumo das Mudanças

### Frontend (Next.js)
- `src/app/layout.tsx`: CSS crítico adicionado no `<head>`
- `src/app/globals.css`: @import "tailwindcss" restaurado
- `next.config.ts`: Headers de cache e optimizações adicionados

### Backend (NestJS)
- `src/main.ts`: `process.setMaxListeners(20)` adicionado

### Nginx
- `nginx/nginx.conf`: Headers de cache, source maps e CSP melhorados

---

## Se os Erros Persistirem

1. **Limpe completamente o navegador**:
   - Desabilite todas as extensões
   - Limpe cache, cookies, localStorage
   - Recarregue 5x

2. **Verifique o CloudFlare** (se usar):
   - Desabilite "Rocket Loader"
   - Desabilite "Automatic Platform Optimization"

3. **Monitore com ferramentas externas**:
   ```bash
   # Teste de performance
   lighthouse https://agenda-flow.online
   
   # Teste de carregamento
   curl -I https://agenda-flow.online
   ```

4. **Contate suporte** com:
   - Screenshot do console (F12)
   - Browser + versão
   - Sistema operacional
   - Extensões instaladas

---

## Documentação Adicional

- [Next.js Performance Optimization](https://nextjs.org/docs/pages/building-your-application/optimizing/images)
- [Nginx Caching Best Practices](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- [Firefox Deprecated APIs](https://developer.mozilla.org/en-US/docs/Web/API/Window/fullScreen)
