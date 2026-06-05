#!/bin/bash
# Script para verificar e monitorar erros comuns do AgendaFlow
# Uso: bash check_errors.sh [URL]

URL="${1:-http://localhost:3000}"
echo "🔍 Verificando erros em: $URL"
echo "-------------------------------------------"

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Verificar se o site está online
echo -e "\n${YELLOW}1. Verificando disponibilidade do site...${NC}"
if curl -s -f "$URL" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Site está online${NC}"
else
    echo -e "${RED}✗ Site não está respondendo${NC}"
    exit 1
fi

# 2. Verificar status do Backend
echo -e "\n${YELLOW}2. Verificando Backend API...${NC}"
if curl -s -f "${URL/http:\/\/*/http:\/\/localhost:}:3001/api/health" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend está respondendo${NC}"
else
    echo -e "${RED}✗ Backend não está respondendo em :3001${NC}"
fi

# 3. Verificar headers de cache
echo -e "\n${YELLOW}3. Verificando cache headers...${NC}"
CACHE_HEADER=$(curl -s -I "$URL" | grep -i "cache-control" | head -1)
if [ -z "$CACHE_HEADER" ]; then
    echo -e "${YELLOW}⚠ Cache headers não configurados${NC}"
else
    echo -e "${GREEN}✓ Cache headers: ${CACHE_HEADER}${NC}"
fi

# 4. Verificar CSP headers
echo -e "\n${YELLOW}4. Verificando Content Security Policy...${NC}"
CSP_HEADER=$(curl -s -I "$URL" | grep -i "content-security-policy" | head -1)
if [ -z "$CSP_HEADER" ]; then
    echo -e "${YELLOW}⚠ CSP não configurado${NC}"
else
    echo -e "${GREEN}✓ CSP configurado${NC}"
fi

# 5. Verificar CORS headers
echo -e "\n${YELLOW}5. Verificando CORS headers...${NC}"
CORS_HEADER=$(curl -s -I "$URL" | grep -i "access-control" | head -1)
if [ -z "$CORS_HEADER" ]; then
    echo -e "${YELLOW}⚠ CORS headers não encontrados${NC}"
else
    echo -e "${GREEN}✓ CORS configurado${NC}"
fi

# 6. Teste de carregamento de CSS
echo -e "\n${YELLOW}6. Verificando carregamento de CSS...${NC}"
CSS_CHECK=$(curl -s "$URL" | grep -c "tailwindcss\|globals.css")
if [ "$CSS_CHECK" -gt 0 ]; then
    echo -e "${GREEN}✓ CSS está sendo carregado${NC}"
else
    echo -e "${RED}✗ CSS pode não estar sendo carregado corretamente${NC}"
fi

# 7. Verificar console errors com Lighthouse (se disponível)
if command -v lighthouse &> /dev/null; then
    echo -e "\n${YELLOW}7. Executando Lighthouse...${NC}"
    lighthouse "$URL" --chrome-flags="--headless" --output=json > /tmp/lighthouse.json 2>/dev/null
    if [ -f /tmp/lighthouse.json ]; then
        echo -e "${GREEN}✓ Lighthouse report disponível em /tmp/lighthouse.json${NC}"
    fi
fi

echo -e "\n${YELLOW}-------------------------------------------${NC}"
echo -e "${GREEN}✓ Verificação concluída!${NC}"
echo ""
echo "Próximos passos:"
echo "1. Limpe o cache do navegador (Ctrl+Shift+Delete)"
echo "2. Recarregue sem cache (Ctrl+Shift+R ou Cmd+Shift+R)"
echo "3. Abra DevTools (F12) e verifique Console"
echo "4. Procure por erros vermelhos sobre CSS ou layout"
