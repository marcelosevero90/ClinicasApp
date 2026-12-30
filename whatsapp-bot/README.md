# Robô Local de WhatsApp — ClínicaVende

Este aplicativo roda no seu Windows 10/11 (porta **4546**, sem conflito com a porta `4545` do Selo NFS), conecta um número de WhatsApp via QR Code e consome automaticamente a fila de:
- **Follow-up de Orçamentos** (D+2, D+5, D+15)
- **Retorno / Recall de Pacientes** (ex.: 6 meses)
- **Convites de Avaliação Google**

## Como iniciar
1. Dê duplo clique em `iniciar.bat` (na primeira vez ele instala as dependências automaticamente).
2. A interface abrirá em `http://localhost:4546`.
3. Escaneie o QR Code com o WhatsApp Business do celular dedicado.
4. Deixe o **Modo Automático** ligado e o notebook sem suspender.
