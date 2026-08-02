import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  @IsNotEmpty()
  workspaceName!: string;
}

export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(data: RegisterDto) {
    const { name, password, workspaceName } = data;
    const email = data.email.trim().toLowerCase();

    if (!email || !name.trim() || !workspaceName.trim()) {
      this.logger.error('Email não fornecido no DTO de registro');
      throw new ConflictException('Preencha todos os campos obrigatórios.');
    }

    // Never log the registration DTO: it contains the user's password.
    this.logger.log(`Tentativa de registro para o e-mail: ${email}`);

    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) throw new ConflictException('Usuário já existe');

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create Workspace and User in a transaction
    try {
      return await this.prisma.$transaction(async (tx) => {
        const normalizedName = workspaceName
          .trim()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        // A UUID suffix avoids the former 1-in-1000 slug collision in production.
        const slug = `${normalizedName || 'workspace'}-${randomUUID()}`;

        const workspace = await tx.workspace.create({
          data: {
            name: workspaceName.trim(),
            slug,
          },
        });

        const user = await tx.user.create({
          data: {
            name: name.trim(),
            email,
            password: hashedPassword,
            role: Role.ADMIN,
            workspaceId: workspace.id,
          },
        });

        return {
          access_token: this.jwtService.sign({
            sub: user.id,
            email: user.email,
            workspaceId: user.workspaceId,
            role: user.role,
          }),
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            workspaceId: user.workspaceId,
            workspaceName: workspace.name,
            role: user.role,
          },
        };
      });
    } catch (error) {
      const safeContext = `email=${email}, workspace=${workspaceName}`;

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.logger.warn(
          `Conflito ao registrar usuário (${safeContext}) - código Prisma: ${error.code}`,
        );
        throw new ConflictException('Já existe um usuário cadastrado com este e-mail.');
      }

      const errorDetails =
        error instanceof Error
          ? error.stack ?? error.message
          : JSON.stringify(error, Object.getOwnPropertyNames(error));

      this.logger.error(
        `Erro ao registrar usuário (${safeContext})`,
        errorDetails,
      );

      throw new InternalServerErrorException(
        'Ocorreu um erro interno ao processar seu cadastro. Tente novamente mais tarde.',
      );
    }
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { workspace: true },
    });
    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Credenciais inválidas');

    return {
      access_token: this.jwtService.sign({
        sub: user.id,
        email: user.email,
        workspaceId: user.workspaceId,
        role: user.role,
      }),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        workspaceId: user.workspaceId,
        workspaceName: user.workspace.name,
        role: user.role,
      },
    };
  }

  private generateToken(user: Record<string, unknown>) {
    const payload = {
      sub: user.id as string,
      email: user.email as string,
      workspaceId: user.workspaceId as string,
      role: user.role as string,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id as string,
        name: user.name as string,
        email: user.email as string,
        workspaceId: user.workspaceId as string,
        role: user.role as string,
      },
    };
  }
}
