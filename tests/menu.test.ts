// EASY · Menu API · Tasks E1, E2, E3
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { z } from 'zod'
import { createApp } from '../src/app'
import { DishSchema } from '../src/menu'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

describe('E1 · GET /api/menu', () => {
  // Example to get you started
  it('returns all four dishes in the promised shape', async () => {
    const res = await request(app).get('/api/menu')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(4)
    expect(() => z.array(DishSchema).parse(res.body)).not.toThrow()
  })

  it('returns Cloudberry Parfait when requesting dish 4', async () => {

    const res = await request(app).get('/api/menu/4')

    // Assert
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 4,
      name: 'Cloudberry Parfait',
      price: 125,
      category: 'DESSERT',
      vegetarian: true,
    })
    expect(() => DishSchema.parse(res.body)).not.toThrow()
  })

  it.each(['99', 'abc', '0'])('returns 404 for unknown id %s', async (id) => {

    const res = await request(app).get(`/api/menu/${id}`)


    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Dish not found' })
  })

})

describe('E2 · POST /api/menu', () => {
  it('creates a dish with 201, assigns id 5, and defaults vegetarian to false', async () => {

    const newDish = {
      name: '  Swedish Meatballs  ',
      price: 215,
      category: 'MAIN',
    }

    const res = await request(app).post('/api/menu').send(newDish)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      id: 5,
      name: 'Swedish Meatballs',
      price: 215,
      category: 'MAIN',
      vegetarian: false,
    })
    expect(() => DishSchema.parse(res.body)).not.toThrow()
  })
  it('adds the new dish so GET /api/menu returns 5 dishes', async () => {
    await request(app).post('/api/menu').send({
      name: 'Swedish Meatballs',
      price: 215,
      category: 'MAIN',
    })

    const res = await request(app).get('/api/menu')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(5)
    expect(res.body).toContainEqual({
      id: 5,
      name: 'Swedish Meatballs',
      price: 215,
      category: 'MAIN',
      vegetarian: false,
    })
  })
  it.each([
    { label: 'a negative price', override: { price: -50 }, field: 'price' },
    { label: 'a price sent as text', override: { price: '210' }, field: 'price' },
    { label: 'a price with decimals', override: { price: 149.5 }, field: 'price' },
    { label: 'a price above 1000', override: { price: 1001 }, field: 'price' },
    { label: 'an unknown category', override: { category: 'SNACK' }, field: 'category' },
    { label: 'a name that is only spaces', override: { name: '   ' }, field: 'name' },
  ])('rejects $label with 400', async ({ override, field }) => {
    const dish = {
      name: 'Swedish Meatballs',
      price: 215,
      category: 'MAIN',
      ...override,
    }

    const res = await request(app).post('/api/menu').send(dish)

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Validation failed')
    expect(res.body.issues).toHaveProperty(field)
  })


})


describe('E3 · GET /api/menu with filters', () => {
  it('filters by category=MAIN and returns only the 2 main courses', async () => {
    const res = await request(app).get('/api/menu').query({ category: 'MAIN' })

    expect(res.status).toBe(200)
    const dishes = z.array(DishSchema).parse(res.body)
    expect(dishes).toHaveLength(2)
    expect(dishes.every((d) => d.category === 'MAIN')).toBe(true)
  })

  it('filters by vegetarian=true and returns only the 2 vegetarian dishes', async () => {
    const res = await request(app).get('/api/menu').query({ vegetarian: 'true' })

    expect(res.status).toBe(200)
    const dishes = z.array(DishSchema).parse(res.body)
    expect(dishes).toHaveLength(2)
    expect(dishes.every((d) => d.vegetarian === true)).toBe(true)
  })

  it('combines category and vegetarian filters', async () => {
    const res = await request(app)
      .get('/api/menu')
      .query({ category: 'MAIN', vegetarian: 'true' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual([
      {
        id: 3,
        name: 'Mushroom Risotto',
        price: 245,
        category: 'MAIN',
        vegetarian: true,
      },
    ])
  })

  it('returns 200 with an empty list when no dishes match the filter', async () => {
    const res = await request(app)
      .get('/api/menu')
      .query({ category: 'STARTER', vegetarian: 'true' })

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
  it.each([
    { label: 'category=SNACK', query: { category: 'SNACK' }, field: 'category' },
    { label: 'vegetarian=yes', query: { vegetarian: 'yes' }, field: 'vegetarian' },
  ])('rejects invalid filter $label with 400', async ({ query, field }) => {
    const res = await request(app).get('/api/menu').query(query)

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Validation failed')
    expect(res.body.issues).toHaveProperty(field)
  })

})