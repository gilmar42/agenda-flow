import 'dotenv/config';
import { PrismaClient, AppointmentStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando semente de dados...');

  // 1. Criar Workspace primeiro (pois o User e o Client dependem dele)
  const workspace = await prisma.workspace.upsert({
    where: { id: 'test-workspace-id' },
    update: {},
    create: {
      id: 'test-workspace-id',
      name: 'Agenda Flow Clínica',
      slug: 'clinica-integrada', // Slug é obrigatório no schema
    },
  });

  // 2. Criar Usuário Admin vinculado ao Workspace
  const hashedPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@agendaflow.com' },
    update: {},
    create: {
      email: 'admin@agendaflow.com',
      password: hashedPassword,
      name: 'Gilmar Dutra',
      workspace: { connect: { id: workspace.id } }, // Usando connect para segurança total
    },
  });

  // 3. Criar Cliente de Teste vinculado ao Workspace (usando upsert para idempotência)
  const client = await prisma.client.upsert({
    where: { phone: '5511999998888' },
    update: {
      name: 'João Silva (Teste)',
      email: 'joao@teste.com',
      score: 100,
    },
    create: {
      name: 'João Silva (Teste)',
      phone: '5511999998888',
      email: 'joao@teste.com',
      workspace: { connect: { id: workspace.id } },
      score: 100,
    },
  });

  // 4. Criar Agendamento de Teste (para amanhã às 10h)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const endTime = new Date(tomorrow);
  endTime.setHours(11, 0, 0, 0);

  await prisma.appointment.create({
    data: {
      startTime: tomorrow,
      endTime: endTime,
      status: AppointmentStatus.PENDING,
      noShowRisk: 0.1,
      client: { connect: { id: client.id } },
      workspace: { connect: { id: workspace.id } },
    },
  });

  console.log('✅ Dados iniciais criados com sucesso!');
  console.log('👉 Usuário: admin@agendaflow.com');
  console.log('👉 Senha: admin123');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
