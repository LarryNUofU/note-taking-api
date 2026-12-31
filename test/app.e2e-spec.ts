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
      .expect('Note taking API is running!');
  });

  it('creates a user and rejects duplicate usernames', async () => {
    await request(app.getHttpServer())
      .post('/users')
      .send({ username: 'charlie' })
      .expect(201)
      .expect(({ body }) => expect(body).toMatchObject({ username: 'charlie' }));

    await request(app.getHttpServer())
      .post('/users')
      .send({ username: 'charlie' })
      .expect(409);
  });

  it('deletes a user and all of their notes', async () => {
    await request(app.getHttpServer()).post('/users').send({ username: 'alice' }).expect(201);
    await request(app.getHttpServer())
      .post('/users/alice/notes')
      .send({ title: 'First note', content: 'First content' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/users/alice/notes')
      .send({ title: 'Second note', content: 'Second content' })
      .expect(201);

    await request(app.getHttpServer()).delete('/users/alice').expect(200);

    await request(app.getHttpServer())
      .post('/users')
      .send({ username: 'alice' })
      .expect(201);
    await request(app.getHttpServer())
      .get('/users/alice/notes')
      .expect(200)
      .expect([]);
  });

  it('creates, reads, updates, and deletes a note', async () => {
    await request(app.getHttpServer()).post('/users').send({ username: 'alice' }).expect(201);

    const createResponse = await request(app.getHttpServer())
      .post('/users/alice/notes')
      .send({ title: 'Test note', content: 'Test content' })
      .expect(201);

    expect(createResponse.body).toMatchObject({
      title: 'Test note',
      content: 'Test content',
    });

    const id = createResponse.body.id;

    await request(app.getHttpServer())
      .put(`/users/alice/notes/${id}`)
      .send({ title: 'Updated note', content: 'Updated content' })
      .expect(200);

    await request(app.getHttpServer())
      .get(`/users/alice/notes/${id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.title).toBe('Updated note');
        expect(body.content).toBe('Updated content');
      });

    await request(app.getHttpServer())
      .delete(`/users/alice/notes/${id}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/users/alice/notes/${id}`)
      .expect(404);
  });

  it('does not expose notes to another username', async () => {
    await request(app.getHttpServer()).post('/users').send({ username: 'alice' }).expect(201);
    await request(app.getHttpServer()).post('/users').send({ username: 'bob' }).expect(201);

    const createResponse = await request(app.getHttpServer())
      .post('/users/alice/notes')
      .send({ title: 'Private note', content: 'Alice only' })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/users/bob/notes/${createResponse.body.id}`)
      .expect(404);

    await request(app.getHttpServer())
      .put(`/users/bob/notes/${createResponse.body.id}`)
      .send({ title: 'Hijacked', content: 'Not yours' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/users/bob/notes/${createResponse.body.id}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/users/alice/notes/${createResponse.body.id}`)
      .expect(200)
      .expect(({ body }) => expect(body.title).toBe('Private note'));

    await request(app.getHttpServer())
      .get('/users/bob/notes')
      .expect(200)
      .expect([]);
  });

  it('rejects unknown users without creating them', async () => {
    await request(app.getHttpServer()).get('/users/unknown/notes').expect(404);

    await request(app.getHttpServer())
      .post('/users/unknown/notes')
      .send({ title: 'Test note', content: 'Test content' })
      .expect(404);

    await request(app.getHttpServer())
      .post('/users')
      .send({ username: 'unknown' })
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
  });
});
