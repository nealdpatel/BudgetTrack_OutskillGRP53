import { PrismaClient } from '@prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import bcrypt from 'bcryptjs'
import { subDays, subMonths, startOfMonth, addDays } from 'date-fns'
import path from 'path'

const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` })
const prisma = new PrismaClient({ adapter })

const categories = [
  { name: 'Client Payment', type: 'income', icon: '💰', color: '#10B981', typicalTag: 'business' },
  { name: 'Project Milestone', type: 'income', icon: '🎯', color: '#059669', typicalTag: 'business' },
  { name: 'Retainer', type: 'income', icon: '🔄', color: '#047857', typicalTag: 'business' },
  { name: 'Platform Payout', type: 'income', icon: '📱', color: '#065F46', typicalTag: 'business' },
  { name: 'Royalty', type: 'income', icon: '👑', color: '#6D28D9', typicalTag: 'business' },
  { name: 'Refund Received', type: 'income', icon: '↩️', color: '#7C3AED', typicalTag: 'personal' },
  { name: 'Other Income', type: 'income', icon: '➕', color: '#8B5CF6', typicalTag: 'both' },
  { name: 'Software & Tools', type: 'expense', icon: '💻', color: '#3B82F6', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Hardware & Equipment', type: 'expense', icon: '🖥️', color: '#2563EB', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Meals & Entertainment', type: 'expense', icon: '🍽️', color: '#F59E0B', typicalTag: 'both', isTaxDeductibleHint: true },
  { name: 'Travel & Transport', type: 'expense', icon: '✈️', color: '#D97706', typicalTag: 'both', isTaxDeductibleHint: true },
  { name: 'Marketing & Advertising', type: 'expense', icon: '📢', color: '#EC4899', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Professional Development', type: 'expense', icon: '📚', color: '#DB2777', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Office & Workspace', type: 'expense', icon: '🏢', color: '#BE185D', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Subscriptions', type: 'expense', icon: '📅', color: '#9333EA', typicalTag: 'both' },
  { name: 'Packaging & Materials', type: 'expense', icon: '📦', color: '#7C3AED', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Contractor Fees', type: 'expense', icon: '🤝', color: '#6D28D9', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Accounting & Legal', type: 'expense', icon: '⚖️', color: '#5B21B6', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Platform Fees', type: 'expense', icon: '💳', color: '#4C1D95', typicalTag: 'business', isTaxDeductibleHint: true },
  { name: 'Groceries', type: 'expense', icon: '🛒', color: '#84CC16', typicalTag: 'personal' },
  { name: 'Rent & Housing', type: 'expense', icon: '🏠', color: '#65A30D', typicalTag: 'personal' },
  { name: 'Personal Transport', type: 'expense', icon: '🚗', color: '#4D7C0F', typicalTag: 'personal' },
  { name: 'Entertainment', type: 'expense', icon: '🎬', color: '#EF4444', typicalTag: 'personal' },
  { name: 'Healthcare', type: 'expense', icon: '🏥', color: '#DC2626', typicalTag: 'personal' },
  { name: 'Utilities', type: 'expense', icon: '💡', color: '#F97316', typicalTag: 'both' },
  { name: 'Other Business', type: 'expense', icon: '💼', color: '#06B6D4', typicalTag: 'business' },
  { name: 'Other Personal', type: 'expense', icon: '🏷️', color: '#0891B2', typicalTag: 'personal' },
]

function makeId(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '-')
}

async function main() {
  console.log('Seeding categories...')
  for (const cat of categories) {
    const id = makeId(cat.name)
    await prisma.category.upsert({
      where: { id },
      update: {},
      create: {
        id,
        ...cat,
        isSystem: true,
      },
    })
  }

  console.log('Seeding demo user...')
  const hashedPassword = await bcrypt.hash('demo123', 12)

  const user = await prisma.user.upsert({
    where: { email: 'demo@flowfund.app' },
    update: {},
    create: {
      email: 'demo@flowfund.app',
      password: hashedPassword,
      displayName: 'Alex Chen',
      baseCurrency: 'USD',
      taxRate: 25,
      onboardingComplete: true,
      occupationType: 'Freelance Designer',
      country: 'US',
    },
  })

  console.log('Seeding clients...')
  const clients = await Promise.all([
    prisma.client.upsert({
      where: { id: 'client-techcorp' },
      update: {},
      create: { id: 'client-techcorp', userId: user.id, name: 'TechCorp Inc', type: 'client' },
    }),
    prisma.client.upsert({
      where: { id: 'client-startup' },
      update: {},
      create: { id: 'client-startup', userId: user.id, name: 'StartupXYZ', type: 'client' },
    }),
    prisma.client.upsert({
      where: { id: 'client-agency' },
      update: {},
      create: { id: 'client-agency', userId: user.id, name: 'Creative Agency', type: 'client' },
    }),
  ])

  const now = new Date()

  const getCatId = (name: string) => makeId(name)

  // Clear existing transactions for demo user
  await prisma.transaction.deleteMany({ where: { userId: user.id } })

  console.log('Seeding transactions...')
  const transactionData = []

  // Last 3 months of transactions
  for (let m = 2; m >= 0; m--) {
    const monthStart = startOfMonth(subMonths(now, m))

    // Income transactions
    transactionData.push({
      userId: user.id,
      amount: 3500,
      type: 'income',
      categoryId: getCatId('Retainer'),
      tag: 'business',
      date: addDays(monthStart, 1),
      note: 'Monthly retainer - TechCorp Inc',
      clientId: clients[0].id,
      isRecurring: true,
      recurrenceFrequency: 'monthly',
      isTaxDeductible: false,
    })

    transactionData.push({
      userId: user.id,
      amount: 2200 + Math.floor(Math.random() * 800),
      type: 'income',
      categoryId: getCatId('Client Payment'),
      tag: 'business',
      date: addDays(monthStart, 8),
      note: 'Logo redesign project',
      clientId: clients[1].id,
      isRecurring: false,
    })

    transactionData.push({
      userId: user.id,
      amount: 1800,
      type: 'income',
      categoryId: getCatId('Project Milestone'),
      tag: 'business',
      date: addDays(monthStart, 15),
      note: 'Website redesign - milestone 2',
      clientId: clients[2].id,
    })

    // Monthly expenses
    transactionData.push({
      userId: user.id,
      amount: 1800,
      type: 'expense',
      categoryId: getCatId('Rent & Housing'),
      tag: 'personal',
      date: addDays(monthStart, 1),
      note: 'Monthly rent',
      isRecurring: true,
      recurrenceFrequency: 'monthly',
    })

    transactionData.push({
      userId: user.id,
      amount: 49.99,
      type: 'expense',
      categoryId: getCatId('Software & Tools'),
      tag: 'business',
      date: addDays(monthStart, 3),
      note: 'Adobe Creative Cloud',
      isRecurring: true,
      recurrenceFrequency: 'monthly',
      isTaxDeductible: true,
    })

    transactionData.push({
      userId: user.id,
      amount: 15.99,
      type: 'expense',
      categoryId: getCatId('Software & Tools'),
      tag: 'business',
      date: addDays(monthStart, 5),
      note: 'Figma Pro',
      isRecurring: true,
      recurrenceFrequency: 'monthly',
      isTaxDeductible: true,
    })

    transactionData.push({
      userId: user.id,
      amount: 120 + Math.floor(Math.random() * 60),
      type: 'expense',
      categoryId: getCatId('Groceries'),
      tag: 'personal',
      date: addDays(monthStart, 4),
      note: 'Weekly groceries',
    })

    transactionData.push({
      userId: user.id,
      amount: 85 + Math.floor(Math.random() * 40),
      type: 'expense',
      categoryId: getCatId('Meals & Entertainment'),
      tag: 'business',
      date: addDays(monthStart, 10),
      note: 'Client lunch meeting',
      isTaxDeductible: true,
    })

    transactionData.push({
      userId: user.id,
      amount: 45 + Math.floor(Math.random() * 20),
      type: 'expense',
      categoryId: getCatId('Personal Transport'),
      tag: 'personal',
      date: addDays(monthStart, 12),
      note: 'Uber rides',
    })

    transactionData.push({
      userId: user.id,
      amount: 150,
      type: 'expense',
      categoryId: getCatId('Utilities'),
      tag: 'both',
      date: addDays(monthStart, 7),
      note: 'Electric & internet',
      isRecurring: true,
      recurrenceFrequency: 'monthly',
    })

    transactionData.push({
      userId: user.id,
      amount: 200 + Math.floor(Math.random() * 100),
      type: 'expense',
      categoryId: getCatId('Professional Development'),
      tag: 'business',
      date: addDays(monthStart, 14),
      note: 'Online course - UX Design',
      isTaxDeductible: true,
    })

    if (m === 0) {
      // Current month extras
      transactionData.push({
        userId: user.id,
        amount: 320,
        type: 'expense',
        categoryId: getCatId('Hardware & Equipment'),
        tag: 'business',
        date: subDays(now, 5),
        note: 'Mechanical keyboard',
        isTaxDeductible: true,
      })

      transactionData.push({
        userId: user.id,
        amount: 65,
        type: 'expense',
        categoryId: getCatId('Entertainment'),
        tag: 'personal',
        date: subDays(now, 3),
        note: 'Netflix & Spotify',
      })

      transactionData.push({
        userId: user.id,
        amount: 250,
        type: 'expense',
        categoryId: getCatId('Marketing & Advertising'),
        tag: 'needs_review',
        date: subDays(now, 2),
        note: 'LinkedIn ads',
        isTaxDeductible: true,
      })
    }
  }

  for (const tx of transactionData) {
    await prisma.transaction.create({ data: tx as Parameters<typeof prisma.transaction.create>[0]['data'] })
  }

  console.log('Seeding budgets...')
  await prisma.budget.deleteMany({ where: { userId: user.id } })
  await prisma.budget.createMany({
    data: [
      {
        userId: user.id,
        name: 'Business Expenses',
        scope: 'business_total',
        monthlyLimit: 1000,
        alertAt70: true,
        alertAt90: true,
        alertAt100: true,
        isActive: true,
      },
      {
        userId: user.id,
        name: 'Personal Spending',
        scope: 'personal_total',
        monthlyLimit: 2500,
        alertAt70: true,
        alertAt90: true,
        alertAt100: true,
        isActive: true,
      },
      {
        userId: user.id,
        name: 'Software Tools',
        scope: 'category',
        categoryId: getCatId('Software & Tools'),
        monthlyLimit: 200,
        alertAt70: true,
        alertAt90: true,
        alertAt100: true,
        isActive: true,
      },
    ],
  })

  console.log('Seeding tax reserve...')
  await prisma.taxReserve.deleteMany({ where: { userId: user.id } })
  await prisma.taxReserve.create({
    data: {
      userId: user.id,
      taxRate: 25,
      estimatedOwedYtd: 5250,
      amountReserved: 4000,
      reserveGap: 1250,
    },
  })

  console.log('Seeding savings goals...')
  await prisma.savingsGoal.deleteMany({ where: { userId: user.id } })
  await prisma.savingsGoal.createMany({
    data: [
      {
        userId: user.id,
        name: 'New MacBook Pro',
        targetAmount: 3000,
        currentAmount: 1200,
        targetDate: addDays(now, 90),
        isComplete: false,
      },
      {
        userId: user.id,
        name: 'Emergency Fund',
        targetAmount: 10000,
        currentAmount: 6500,
        targetDate: null,
        isComplete: false,
      },
    ],
  })

  console.log('Seeding complete!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
