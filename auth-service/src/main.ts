import { Logger, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { configDotenv } from 'dotenv';
async function bootstrap() {
  configDotenv();
  const isProd = process.env.NODE_ENV === 'production';
  const logLevels: LogLevel[] = isProd
    ? ['log', 'warn', 'error']
    : ['log', 'warn', 'error', 'debug', 'verbose'];

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: logLevels,
    bufferLogs: true,
  });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Run onModuleDestroy / onApplicationShutdown on SIGTERM/SIGINT (closes the DB pool)
  app.enableShutdownHooks();

  // Needed so req.ip and secure-cookie detection are correct behind a load balancer
  const proxies = config.getOrThrow<number>('TRUST_PROXY');
  if (proxies > 0) app.set('trust proxy', proxies);

  app.use(helmet());
  app.useBodyParser('json', { limit: '100kb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '100kb' });

  const origins = config
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins.length > 0 ? origins : false, // no origins configured = no cross-origin access
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 600,
  });

  // app.setGlobalPrefix('api', { exclude: ['health'] });
  app.useGlobalFilters(new AllExceptionsFilter());

  // Keep connections open slightly longer than a typical load balancer idle timeout (60s)
  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  const port = config.getOrThrow<number>('PORT');
  await app.listen(port, '0.0.0.0');
  logger.log(
    `Listening on port ${port} (${isProd ? 'production' : 'development'})`,
  );
}

process.on('unhandledRejection', (reason) => {
  new Logger('Process').error(`Unhandled rejection: ${String(reason)}`);
});

bootstrap().catch((err) => {
  new Logger('Bootstrap').error(
    `Failed to start: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
});
