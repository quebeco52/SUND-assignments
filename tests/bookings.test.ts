// MEDIUM · Bookings API · Tasks M1, M2, M3
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app'
import { BookingSchema } from '../src/bookings'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

describe('M1 · POST /api/bookings', () => {
  const validBooking = {
    guestName: 'Svensson',
    partySize: 4,
    date: '2026-12-25',
    time: '19:00',
    tableId: 3,
  }

  it('creates a CONFIRMED booking with id 4 matching BookingSchema', async () => {
    const res = await request(app).post('/api/bookings').send(validBooking)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 4,
      ...validBooking,
      status: 'CONFIRMED',
    })
    expect(() => BookingSchema.parse(res.body)).not.toThrow()
  })

  it.each([
    [0, 400],
    [1, 201],
    [8, 201],
    [9, 400],
  ])('partySize %i gives %i', async (partySize, expected) => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, partySize })

    expect(res.status).toBe(expected)
    if (expected === 201) {
      expect(res.body.partySize).toBe(partySize)
      expect(res.body.status).toBe('CONFIRMED')
    } else {
      expect(res.body.issues).toHaveProperty('partySize')
    }
  })

  it.each([
    [0, 400],
    [1, 201],
    [5, 201],
    [6, 400],
  ])('tableId %i gives %i', async (tableId, expected) => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, tableId })

    expect(res.status).toBe(expected)
    if (expected === 201) {
      expect(res.body.tableId).toBe(tableId)
      expect(res.body.status).toBe('CONFIRMED')
    } else {
      expect(res.body.issues).toHaveProperty('tableId')
    }
  })
  it.each([
    { label: 'an impossible date (2026-13-40)', override: { date: '2026-13-40' }, field: 'date' },
    { label: 'a wrong date format (24/12/2026)', override: { date: '24/12/2026' }, field: 'date' },
    { label: 'a time that is not a seating (18:00)', override: { time: '18:00' }, field: 'time' },
  ])('rejects $label with 400', async ({ override, field }) => {
    const res = await request(app)
      .post('/api/bookings')
      .send({ ...validBooking, ...override })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Validation failed')
    expect(res.body.issues).toHaveProperty(field)
  })

  it('filters bookings by date with GET /api/bookings?date=2026-12-24', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .query({ date: '2026-12-24' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    for (const item of res.body) {
      const booking = BookingSchema.parse(item)
      expect(booking.date).toBe('2026-12-24')
    }
  })

  it('rejects an invalid date filter with 400', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .query({ date: '24/12/2026' })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Validation failed')
    expect(res.body.issues).toHaveProperty('date')
  })
})

describe('M2 · double bookings and cancelling', () => {
  it("rejects booking Andersson's table at the same date and time with 409", async () => {
    const res = await request(app).post('/api/bookings').send({
      guestName: 'Berg',
      partySize: 2,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
    })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({
      error: 'That table is already booked at that time',
    })
  })

  it('allows booking the same table at a different time', async () => {
    const res = await request(app).post('/api/bookings').send({
      guestName: 'Berg',
      partySize: 2,
      date: '2026-12-24',
      time: '21:00',
      tableId: 2,
    })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 4,
      guestName: 'Berg',
      partySize: 2,
      date: '2026-12-24',
      time: '21:00',
      tableId: 2,
      status: 'CONFIRMED',
    })
  })

  it("allows booking Nilsson's cancelled slot", async () => {
    const res = await request(app).post('/api/bookings').send({
      guestName: 'Holm',
      partySize: 4,
      date: '2026-12-31',
      time: '21:00',
      tableId: 5,
    })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 4,
      guestName: 'Holm',
      partySize: 4,
      date: '2026-12-31',
      time: '21:00',
      tableId: 5,
      status: 'CONFIRMED',
    })
  })
  it('frees the slot after cancelling Andersson so a new booking succeeds', async () => {
    const cancelRes = await request(app).post('/api/bookings/1/cancel')
    expect(cancelRes.status).toBe(200)
    expect(cancelRes.body.status).toBe('CANCELLED')

    const bookRes = await request(app).post('/api/bookings').send({
      guestName: 'Berg',
      partySize: 2,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
    })

    expect(bookRes.status).toBe(201)
    expect(bookRes.body).toEqual({
      id: 4,
      guestName: 'Berg',
      partySize: 2,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
      status: 'CONFIRMED',
    })
  })

  it('rejects cancelling an already cancelled booking with 409', async () => {
    await request(app).post('/api/bookings/1/cancel')

    const res = await request(app).post('/api/bookings/1/cancel')

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'Booking is already cancelled' })
  })

  it('returns 404 when cancelling an unknown booking id', async () => {
    const res = await request(app).post('/api/bookings/99/cancel')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Booking not found' })
  })

})

describe('M3 · PATCH /api/bookings/:id', () => {
  it('changes only partySize without conflicting with itself and saves the change', async () => {
    const patchRes = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 6 })

    const expected = {
      id: 1,
      guestName: 'Andersson',
      partySize: 6,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
      status: 'CONFIRMED',
    }

    expect(patchRes.status).toBe(200)
    expect(patchRes.body).toEqual(expected)

    const getRes = await request(app).get('/api/bookings/1')
    expect(getRes.status).toBe(200)
    expect(getRes.body).toEqual(expected)
  })

  it('rejects moving into a taken slot with 409 and leaves the booking unchanged', async () => {
    // Booking 2 (Lind) already holds 2026-12-24 at 17:00 on table 1
    const patchRes = await request(app)
      .patch('/api/bookings/1')
      .send({ time: '17:00', tableId: 1 })

    expect(patchRes.status).toBe(409)
    expect(patchRes.body).toEqual({
      error: 'That table is already booked at that time',
    })

    const getRes = await request(app).get('/api/bookings/1')
    expect(getRes.status).toBe(200)
    expect(getRes.body).toEqual({
      id: 1,
      guestName: 'Andersson',
      partySize: 4,
      date: '2026-12-24',
      time: '19:00',
      tableId: 2,
      status: 'CONFIRMED',
    })
  })

  it('ignores disallowed fields like guestName', async () => {
    const res = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 5, guestName: 'Someone Else' })

    expect(res.status).toBe(200)
    expect(res.body.partySize).toBe(5)
    expect(res.body.guestName).toBe('Andersson')
  })
  it('rejects an empty body with 400', async () => {
    const res = await request(app).patch('/api/bookings/1').send({})

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Nothing to update' })
  })

  it('rejects partySize 20 with 400', async () => {
    const res = await request(app)
      .patch('/api/bookings/1')
      .send({ partySize: 20 })

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Validation failed')
    expect(res.body.issues).toHaveProperty('partySize')
  })

  it('rejects changing a cancelled booking with 409', async () => {
    const res = await request(app)
      .patch('/api/bookings/3')
      .send({ partySize: 4 })

    expect(res.status).toBe(409)
    expect(res.body).toEqual({ error: 'A cancelled booking cannot be changed' })
  })

  it('returns 404 when patching an unknown booking id', async () => {
    const res = await request(app)
      .patch('/api/bookings/99')
      .send({ partySize: 4 })

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Booking not found' })
  })
})

