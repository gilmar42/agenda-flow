import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  InternalServerErrorException,
  BadRequestException,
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
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const workspaceName =
      typeof data.workspaceName === 'string' ? data.workspaceName.trim() : '';
    const password = typeof data.password === 'string' ? data.password : '';

    if (!email || !name || !workspaceName || password.length < 6) {
      this.logger.warn(
        `Dados de registro inválidos ou incompletos: email=${Boolean(data.email)}, name=${Boolean(data.name)}, workspaceName=${Boolean(data.workspaceName)}, passwordLength=${password.length}`,
      );
      throw new BadRequestException('Preencha todos os campos obrigatórios corretamente.');
    }

    // Never log the registration DTO: it contains the user's password.
    this.logger.log(`Tentativa de registro para o e-mail: ${email}`);

    let existingUser;
    try {
      existingUser = await this.prisma.user.findUnique({
        where: { email },
      });
    } catch (error) {
      this.logger.error(
        `Falha ao consultar usuário para registro: email=${email}`,
        error instanceof Error
          ? (error.stack ?? error.message)
          : JSON.stringify(error),
      );
      throw new InternalServerErrorException(
        'Não foi possível acessar o banco de dados. Tente novamente mais tarde.',
      );
    }
    if (existingUser) throw new ConflictException('Usuário já existe');

    let hashedPassword: string;
    try {
      hashedPassword = await bcrypt.hash(password, 10);
    } catch (hashError) {
      this.logger.error(
        `Falha ao hashear a senha para registro: email=${email}`,
        hashError instanceof Error ? hashError.stack ?? hashError.message : JSON.stringify(hashError),
      );
      throw new InternalServerErrorException(
        'Erro ao processar a senha. Tente novamente mais tarde.',
      );
    }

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
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    try {
      const user = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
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
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;

      this.logger.error(
        `Erro ao realizar login: email=${normalizedEmail || '[vazio]'}`,
        error instanceof Error
          ? (error.stack ?? error.message)
          : JSON.stringify(error),
      );
      throw new InternalServerErrorException(
        'Não foi possível realizar o login. Tente novamente mais tarde.',
      );
    }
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
