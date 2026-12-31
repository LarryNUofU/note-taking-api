import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    process.env.DATABASE_PATH = ':memory:';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('creates, reads, updates, and deletes a note', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/notes')
      .send({ title: 'Test note', content: 'Test content' })
      .expect(201);

    expect(createResponse.body).toMatchObject({
      title: 'Test note',
      content: 'Test content',
    });

    const id = createResponse.body.id;

    await request(app.getHttpServer())
      .put(`/notes/${id}`)
      .send({ title: 'Updated note', content: 'Updated content' })
      .expect(200);

    await request(app.getHttpServer())
      .get(`/notes/${id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.title).toBe('Updated note');
        expect(body.content).toBe('Updated content');
      });

    await request(app.getHttpServer())
      .delete(`/notes/${id}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/notes/${id}`)
      .expect(404);
  });

  afterEach(async () => {
    await app.close();
  });
});
