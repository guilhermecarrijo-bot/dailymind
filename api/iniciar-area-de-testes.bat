@echo off
setlocal
cd /d "%~dp0"
echo Iniciando o DailyMind em MODO DE TESTES (banco separado; dados reais nao sao usados)...
echo Area de testes: http://127.0.0.1:3001/testes
echo Para parar, pressione Ctrl+C nesta janela.
echo.
node testes\iniciarModoTestes.js
echo.
echo O modo de testes foi encerrado.
pause
