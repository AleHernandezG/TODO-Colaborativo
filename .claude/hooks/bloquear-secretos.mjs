#!/usr/bin/env node
import { Buffer } from 'node:buffer'
import { basename } from 'node:path'

import { isTerminal, readPayload } from './lib/payload.mjs'

const SECRET_SHAPES = [
  { name: 'una secret key de Supabase', pattern: /\bsb_secret_[A-Za-z0-9_-]{16,}/ },
  { name: 'una clave privada', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'una clave de AWS', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'un token de GitHub', pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'un token de Expo', pattern: /\bEXPO_TOKEN\s*[:=]\s*["']?[A-Za-z0-9_-]{30,}/ },
  { name: 'un token de autenticación de Sentry', pattern: /\bsntrys_[A-Za-z0-9+/=_-]{40,}/ },
  {
    name: 'una conexión a Postgres con su contraseña',
    pattern: /\bpostgres(?:ql)?:\/\/[^\s:@/]+:(?![[<*${]|password@|postgres@)[^\s@]{8,}@/i,
  },
]
const HAND_ASSIGNED_KEY = {
  name: 'una clave asignada a mano',
  pattern:
    /\b(api[_-]?key|secret|token|password|service[_-]?role)\b["']?\s*[:=]\s*["'][^"'\s]{16,}["']/i,
}
const JWT = /\beyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g
const FILES_WITHOUT_SECRETS_CHECK = new Set(['.env.example'])

function hasServiceRoleJwt(text) {
  return [...text.matchAll(JWT)].some(([, claims]) => {
    try {
      return JSON.parse(Buffer.from(claims, 'base64url').toString('utf8')).role === 'service_role'
    } catch {
      return false
    }
  })
}

function findSecret(texts, shapes) {
  const shape = shapes.find(({ pattern }) => texts.some((text) => pattern.test(text)))
  if (shape) return shape.name
  return texts.some(hasServiceRoleJwt) ? 'una service key de Supabase (JWT service_role)' : null
}

const payload = readPayload()
if (!payload) process.exit(0)

const toolInput = payload.tool_input ?? {}
const fromTerminal = isTerminal(payload)
const filePath = typeof toolInput.file_path === 'string' ? toolInput.file_path : ''
if (FILES_WITHOUT_SECRETS_CHECK.has(basename(filePath))) process.exit(0)

const texts = (
  fromTerminal
    ? [toolInput.command]
    : [
        toolInput.content,
        toolInput.new_string,
        ...(toolInput.edits ?? []).map((edit) => edit?.new_string),
      ]
).filter((text) => typeof text === 'string')

const found = findSecret(
  texts,
  fromTerminal ? SECRET_SHAPES : [...SECRET_SHAPES, HAND_ASSIGNED_KEY],
)
if (found) {
  const where = fromTerminal ? 'la orden' : `lo que ibas a escribir en ${filePath}`
  process.stderr.write(
    `Bloqueado: ${where} parece contener ${found}. ` +
      'Los secretos viven en .env, que la sesión no lee ni escribe. El código los lee de process.env ' +
      'y un script los recibe con `node --env-file=.env`; ' +
      'en tests y fixtures va un valor falso corto y evidente, como "test-key".\n',
  )
  process.exit(2)
}
process.exit(0)
