// ABOUTME: Emits quizzes/<topic>.js, the script form of quizzes/<topic>.json the legacy quiz runtime loads,
// ABOUTME: straight from the quiz collection (the same bytes shape as scripts/build-quizzes-bundle.mjs writes).
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCollection('quizzes')).map((q) => ({ params: { topic: q.id }, props: { bank: q.data } }));

export const GET: APIRoute = ({ params, props }) => {
  const body = `window.MVQuizBank = window.MVQuizBank || {};\nwindow.MVQuizBank[${JSON.stringify(params.topic)}] = ${JSON.stringify(props.bank)};\n`;
  return new Response(body, { headers: { 'content-type': 'text/javascript; charset=utf-8' } });
};
