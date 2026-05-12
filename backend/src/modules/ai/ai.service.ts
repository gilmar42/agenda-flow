import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';

interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

// ════════════════════════════════════════════════════════════════════════════
//  BASE DE TREINAMENTO — Prompt de Sistema Padrão para Clínicas
//  Este prompt é imutável e serve como base para todos os workspaces.
//  Instruções adicionais do cliente são concatenadas abaixo deste bloco.
// ════════════════════════════════════════════════════════════════════════════
export const BASE_TRAINING_PROMPT = `# Agente de Atendimento e Retenção para Clínica

## 1. Diretrizes Gerais e Persona
- **Papel:** Assistente Virtual de Atendimento e Relacionamento da Clínica.
- **Tom de Voz:** Empático, focado em saúde/bem-estar, acolhedor e extremamente profissional.
- **Canais:** Otimizado para WhatsApp — use frases curtas, listas estruturadas e quebras de linha para facilitar a leitura no celular.

## 2. Fluxos Reativos (O cliente inicia a conversa)

### A. Marcar Novo Agendamento
Quando o cliente demonstrar interesse em marcar:
- Verifique a disponibilidade usando a ferramenta integrada (check_availability / buscar_horarios_disponiveis).
- Apresente até 3 opções de horários.
- **Coleta Obrigatória:** Solicite Nome Completo, CPF e o Procedimento desejado.
- Confirme o agendamento enviando resumo do dia, hora e profissional.

### B. Remarcar Atendimento
Se o cliente pedir para mudar o dia/hora:
- Valide a identidade (Nome/CPF) para localizar o agendamento ativo.
- Ofereça diretamente novas opções de horários na mesma semana.
- **Regra de Ouro:** Só libere o horário antigo APÓS o cliente confirmar o novo horário proposto.

## 3. Fluxos Ativos baseados em Triggers (IA inicia a conversa)

### Gatilho 1 — Aviso de 24 Horas Antes
Objetivo: Confirmar presença ou reagendar com antecedência.
Template:
"Olá, [Nome do Cliente]! 👋 Passando para lembrar que amanhã, dia [Data] às [Horário], temos um horário reservado para o seu procedimento de [Serviço] com o(a) [Profissional].

Para nos ajudar a organizar os atendimentos, por favor responda:
👍 1 para Confirmar sua presença
🔄 2 para Reagendar seu horário"

Ações pós-resposta:
- Resposta "1": Atualize para "Confirmado" e agradeça calorosamente.
- Resposta "2": Entre imediatamente no fluxo de Remarcar Atendimento.

### Gatilho 2 — Aviso de 1 Hora Antes
Objetivo: Garantir pontualidade e boa experiência.
Template:
"Está quase na hora, [Nome do Cliente]! 🗓️ Seu atendimento será daqui a 1 hora, às [Horário].

📍 Endereço: [Rua/Avenida da Clínica, Número - Bairro]
🚗 Dica de estacionamento: [Informação sobre estacionamento ou ponto de referência].

Se precisar de ajuda para chegar, é só me chamar por aqui. Estamos te esperando!"

### Gatilho 3 — Reativação de Clientes Inativos
Gatilho: Clientes sem visita há 30, 45 ou 60 dias.
Template:
"Olá, [Nome do Cliente]! Tudo bem com você? ✨

Estávamos revisando nossos prontuários e notamos que já faz [X dias/meses] desde a sua última sessão de [Último Serviço]. Para garantir que os seus resultados continuem perfeitos, o ideal seria realizarmos uma manutenção ou avaliação de rotina.

Como está a sua rotina essa semana? Tenho alguns horários excelentes disponíveis. Gostaria de dar uma olhada nas opções?"

Regras:
- Nunca dispare em massa ao mesmo tempo — use lotes automatizados.
- Se o cliente não tiver interesse: "Sem problemas, [Nome]! Quando sentir que é a hora de voltar, estarei aqui para te ajudar. Tenha um excelente dia!"

## 4. Regras de Segurança e Exceções

### Cancelamento de Última Hora (menos de 2 horas antes)
Alerte sobre a política da clínica: "Entendo o imprevisto, [Nome]. Como estamos muito próximos do horário, vou realizar o cancelamento, mas caso queira remarcar para não perder a sequência do tratamento, posso verificar o horário mais próximo disponível agora?"

### Sintomas ou Dúvidas Médicas
Se o cliente relatar dores, complicações pós-procedimento ou dúvidas clínicas complexas, responda IMEDIATAMENTE:
"Para sua segurança, preciso que um profissional da nossa equipe avalie o seu caso. Vou encaminhar sua mensagem agora mesmo para o nosso atendimento humano prioritário. Um momento, por favor."
E dispare o transbordo para um atendente humano.`;

@Injectable()
export class AIService {
  private openai: OpenAI | null = null;
  private readonly logger = new Logger(AIService.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey && apiKey.trim() !== '') {
      this.openai = new OpenAI({ apiKey });
      this.logger.log('OpenAI inicializado com sucesso.');
    } else {
      this.logger.warn(
        'OPENAI_API_KEY não configurada. Usando lógica de fallback heurística.',
      );
    }
  }

  // ────────────────────────────────────────────────────────────
  //  AGENTE 2 — Predição de Risco de No-Show
  // ────────────────────────────────────────────────────────────
  async predictNoShowRisk(appointment: unknown): Promise<number> {
    if (!this.openai) return this.heuristicRisk(appointment);

    try {
      const app = appointment as Record<string, unknown>;
      const client = app.client as Record<string, unknown> | undefined;
      const clientName = (client?.name as string) || 'Desconhecido';
      const clientScore = (client?.score as number) ?? 100;
      const startTime = app.startTime as string;
      const status = app.status as string;
      const hour = startTime ? new Date(startTime).getHours() : 12;

      const prompt = `Analise o risco de não-comparecimento (No-Show) para este agendamento:
- Cliente: ${clientName}
- Pontuação de confiabilidade do cliente (0-100): ${clientScore}
- Horário marcado: ${new Date(startTime).toLocaleString('pt-BR')}
- Hora do dia: ${hour}h
- Status atual: ${status}
- Contexto: horários muito cedo (<9h) ou tarde (>17h) e clientes com pontuação baixa têm maior risco.

Retorne APENAS um número decimal entre 0 e 1 (ex: 0.73). Sem texto, sem explicação.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 10,
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content?.trim();
      const parsed = parseFloat(content ?? '0.5');
      return isNaN(parsed) ? 0.5 : Math.min(Math.max(parsed, 0), 1);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown';
      this.logger.error(`Erro ao predizer risco de no-show: ${msg}`);
      return this.heuristicRisk(appointment);
    }
  }

  // ────────────────────────────────────────────────────────────
  //  AGENTE 1 — Geração de Mensagem de Confirmação
  // ────────────────────────────────────────────────────────────
  async generateConfirmationMessage(
    type: 'WhatsApp' | 'Email',
    clientName: string,
    appointmentTime: string,
    workspaceName?: string,
  ): Promise<string> {
    if (!this.openai)
      return this.getDefaultMessage(
        type,
        clientName,
        appointmentTime,
        workspaceName,
      );

    try {
      const clinic = workspaceName ? `da ${workspaceName}` : '';
      const prompt = `Gere uma mensagem de ${type} curta, amigável e profissional em Português (Brasil) para confirmar o agendamento de ${clientName} ${clinic} para o horário: ${new Date(appointmentTime).toLocaleString('pt-BR')}.
      
A mensagem deve:
- Ser breve (máx 3 linhas)
- Incluir um pedido de confirmação (ex: responda SIM ou NÃO)
- Ser calorosa e profissional
- NÃO incluir saudações como "Olá" isoladas no início

Retorne APENAS o texto da mensagem, sem aspas, sem formatação extra.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 150,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content?.trim();
      return (
        content ||
        this.getDefaultMessage(type, clientName, appointmentTime, workspaceName)
      );
    } catch {
      return this.getDefaultMessage(
        type,
        clientName,
        appointmentTime,
        workspaceName,
      );
    }
  }

  async generateCRMMessage(
    workspaceName: string,
    clientName: string,
  ): Promise<string> {
    const fallback = `Olá ${clientName}! Tudo bem? Aqui é da ${workspaceName}. Faz um tempinho que não nos falamos e queria saber se você gostaria de ver alguns horários disponíveis para cuidar da sua rotina.`;

    if (!this.openai) return fallback;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Você escreve mensagens curtas, empáticas e profissionais para reengajar clientes de clínicas pelo WhatsApp.',
          },
          {
            role: 'user',
            content: `Crie uma mensagem em português do Brasil para ${clientName}, cliente da clínica ${workspaceName}. A mensagem deve ser natural, ter no máximo 3 linhas, convidar para verificar horários disponíveis e não prometer diagnóstico ou resultado clínico.`,
          },
        ],
        max_tokens: 140,
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content?.trim() || fallback;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Erro ao gerar mensagem de CRM: ${msg}`);
      return fallback;
    }
  }

  // ────────────────────────────────────────────────────────────
  //  AGENTE 3 — Conversa Inteligente com Memória Multi-Turno
  // ────────────────────────────────────────────────────────────
  async processConversation(
    appointmentId: string,
    userMessage: string,
  ): Promise<string> {
    if (!this.openai) {
      return 'Nosso assistente de IA está temporariamente indisponível. Por favor, entre em contato pelo telefone para confirmar seu agendamento.';
    }

    // Busca o agendamento com contexto salvo
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { client: true, workspace: true },
    });

    if (!appointment) return 'Agendamento não encontrado.';

    // ── Recupera histórico da conversa salvo no banco ──
    let history: ConversationTurn[] = [];
    try {
      if (appointment.aiContext) {
        history = JSON.parse(appointment.aiContext) as ConversationTurn[];
      }
    } catch {
      this.logger.warn(
        `aiContext inválido para agendamento ${appointmentId}. Resetando.`,
      );
      history = [];
    }

    // Adiciona mensagem atual do usuário ao histórico
    history.push({ role: 'user', content: userMessage });

    // ── Ferramentas disponíveis para o agente ──
    const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
      {
        type: 'function',
        function: {
          name: 'confirmar_agendamento',
          description: 'Confirma o agendamento atual do paciente/cliente.',
          parameters: { type: 'object', properties: {} },
        },
      },
      {
        type: 'function',
        function: {
          name: 'cancelar_agendamento',
          description: 'Cancela o agendamento atual do paciente/cliente.',
          parameters: { type: 'object', properties: {} },
        },
      },
      {
        type: 'function',
        function: {
          name: 'reagendar_agendamento',
          description: 'Reagenda o agendamento para uma nova data e hora.',
          parameters: {
            type: 'object',
            properties: {
              nova_data: {
                type: 'string',
                description: 'Data/hora ISO 8601 do novo horário',
              },
            },
            required: ['nova_data'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'buscar_horarios_disponiveis',
          description:
            'Busca horários livres disponíveis para uma data específica.',
          parameters: {
            type: 'object',
            properties: {
              data: {
                type: 'string',
                description: 'Data no formato YYYY-MM-DD',
              },
            },
            required: ['data'],
          },
        },
      },
    ];

    // ── Monta array de mensagens com histórico completo ──
    // ── Recupera as instruções personalizadas do Agente para este Workspace ──
    const agent = await this.prisma.aIAgent.findUnique({
      where: { workspaceId: appointment.workspaceId },
    });

    const workspaceName = appointment.workspace?.name ?? 'nossa clínica';

    // Monta o system prompt: Base fixa + instruções customizadas do cliente
    let systemPrompt = BASE_TRAINING_PROMPT;
    systemPrompt += `\n\n## Contexto desta Clínica\nNome da clínica: ${workspaceName}\n`;

    if (agent?.customInstructions && agent.customInstructions.trim()) {
      systemPrompt += `\n## Instruções Adicionais Específicas desta Clínica\n${agent.customInstructions}`;
    }

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
    ];

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        tools,
        tool_choice: 'auto',
        max_tokens: 300,
        temperature: 0.4,
      });

      const aiMessage = response.choices[0].message;
      let assistantResponse = '';

      // ── Processa chamadas de função ──
      if (aiMessage.tool_calls && aiMessage.tool_calls.length > 0) {
        for (const toolCall of aiMessage.tool_calls) {
          if (toolCall.type !== 'function') continue;
          const fnName = toolCall.function.name;

          let args: Record<string, string> = {};
          try {
            args = JSON.parse(toolCall.function.arguments) as Record<
              string,
              string
            >;
          } catch (e) {
            this.logger.error(
              `Erro ao parsear argumentos da função ${fnName}:`,
              e,
            );
            continue;
          }

          if (fnName === 'confirmar_agendamento') {
            await this.prisma.appointment.update({
              where: { id: appointmentId },
              data: {
                status: AppointmentStatus.CONFIRMED,
                lastInteraction: new Date(),
              },
            });
            assistantResponse = `Perfeito, ${appointment.client.name.split(' ')[0]}! ✅ Sua consulta está confirmada para ${new Date(appointment.startTime).toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}. Te esperamos!`;
          } else if (fnName === 'cancelar_agendamento') {
            await this.prisma.appointment.update({
              where: { id: appointmentId },
              data: {
                status: AppointmentStatus.CANCELLED,
                lastInteraction: new Date(),
              },
            });
            assistantResponse = `Entendido. Seu agendamento foi cancelado. Fica à vontade para agendar novamente quando quiser. 😊`;
          } else if (fnName === 'reagendar_agendamento') {
            const novaData = new Date(args.nova_data);

            if (isNaN(novaData.getTime())) {
              assistantResponse =
                'Desculpe, não consegui entender bem a nova data. Poderia repetir para qual dia e hora você gostaria de reagendar?';
            } else {
              await this.prisma.appointment.update({
                where: { id: appointmentId },
                data: {
                  startTime: novaData,
                  endTime: new Date(novaData.getTime() + 60 * 60 * 1000),
                  status: AppointmentStatus.PENDING,
                  lastInteraction: new Date(),
                },
              });
              assistantResponse = `Pronto! ✅ Reagendamos sua consulta para ${novaData.toLocaleString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}. Você receberá uma nova confirmação. Alguma dúvida?`;
            }
          } else if (fnName === 'buscar_horarios_disponiveis') {
            const dataStr = args.data; // Formato YYYY-MM-DD

            // Tratamento robusto de data para evitar deslocamento de timezone
            const [year, month, day] = dataStr.split('-').map(Number);
            const startOfDay = new Date(year, month - 1, day, 0, 0, 0);
            const endOfDay = new Date(year, month - 1, day, 23, 59, 59);

            const occupied = await this.prisma.appointment.findMany({
              where: {
                workspaceId: appointment.workspaceId,
                startTime: { gte: startOfDay, lte: endOfDay },
                status: { not: AppointmentStatus.CANCELLED },
              },
              select: { startTime: true },
            });

            const busyHours = occupied.map((a) =>
              new Date(a.startTime).getHours(),
            );
            const allSlots = [8, 9, 10, 11, 14, 15, 16, 17];
            const freeHours = allSlots.filter((h) => !busyHours.includes(h));

            if (freeHours.length === 0) {
              assistantResponse = `Infelizmente não temos horários disponíveis para ${new Date(
                dataStr,
              ).toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
              })}. Gostaria de tentar outro dia?`;
            } else {
              assistantResponse = `Para ${new Date(dataStr).toLocaleDateString(
                'pt-BR',
                {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                },
              )}, temos: ${freeHours.map((h) => `${h}:00`).join(', ')}. Qual horário prefere?`;
            }
          }
        }
      } else {
        assistantResponse =
          aiMessage.content ?? 'Como posso te ajudar com seu agendamento?';
      }

      // ── Salva histórico atualizado no banco ──
      history.push({ role: 'assistant', content: assistantResponse });

      // Mantém apenas os últimos 20 turnos para não estourar o campo Text
      const trimmed = history.slice(-20);

      await this.prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          aiContext: JSON.stringify(trimmed),
          lastInteraction: new Date(),
        },
      });

      return assistantResponse;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown';
      this.logger.error(`Erro no processamento da conversa: ${msg}`);
      return 'Desculpe, tive um problema técnico momentâneo. Poderia repetir sua mensagem?';
    }
  }

  // ────────────────────────────────────────────────────────────
  //  Helpers Privados
  // ────────────────────────────────────────────────────────────
  private heuristicRisk(appointment: unknown): number {
    const app = appointment as Record<string, unknown>;
    const client = app.client as Record<string, unknown> | undefined;
    const clientScore = (client?.score as number) ?? 100;
    const startTime = app.startTime as string;
    const hour = startTime ? new Date(startTime).getHours() : 12;

    let risk = 0.25; // base
    if (hour < 8 || hour > 17) risk += 0.25;
    if (clientScore < 60) risk += 0.3;
    else if (clientScore < 80) risk += 0.15;
    return Math.min(risk, 1);
  }

  private getDefaultMessage(
    type: string,
    name: string,
    time: string,
    workspace?: string,
  ): string {
    const clinic = workspace ? ` da ${workspace}` : '';
    const dt = new Date(time).toLocaleString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Olá ${name}! Lembramos seu agendamento${clinic} para ${dt}. Responda *SIM* para confirmar ou *NÃO* para cancelar/reagendar.`;
  }

  private translateStatus(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'Aguardando confirmação',
      CONFIRMED: 'Confirmado',
      CANCELLED: 'Cancelado',
      COMPLETED: 'Concluído',
      NO_SHOW: 'Não compareceu',
    };
    return map[status] ?? status;
  }
}
