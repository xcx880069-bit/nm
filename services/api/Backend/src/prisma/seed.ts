import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hoxbox.com' },
    update: {},
    create: {
      email: 'admin@hoxbox.com',
      username: 'admin',
      password: adminPassword,
      role: 'ADMIN',
      isVerified: true,
      coins: 10000,
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Create test user
  const userPassword = await bcrypt.hash('user123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'user@hoxbox.com' },
    update: {},
    create: {
      email: 'user@hoxbox.com',
      username: 'testuser',
      password: userPassword,
      role: 'USER',
      isVerified: true,
      coins: 5000,
    },
  });
  console.log('✅ Test user created:', user.email);

  // Create categories
  const categories = [
    { name: 'Drama', nameAr: 'دراما', slug: 'drama', order: 1 },
    { name: 'Comedy', nameAr: 'كوميديا', slug: 'comedy', order: 2 },
    { name: 'Action', nameAr: 'أكشن', slug: 'action', order: 3 },
    { name: 'Romance', nameAr: 'رومانسية', slug: 'romance', order: 4 },
    { name: 'Thriller', nameAr: 'إثارة', slug: 'thriller', order: 5 },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Categories created');

  // Create sample series
  const dramaCategory = await prisma.category.findUnique({ where: { slug: 'drama' } });
  
  const series = await prisma.series.create({
    data: {
      title: 'The Crown',
      titleAr: 'التاج',
      description: 'The story of Queen Elizabeth II.',
      descriptionAr: 'قصة الملكة إليزابيث الثانية.',
      categoryId: dramaCategory?.id,
      rating: 4.5,
      viewCount: 125000,
      isFeatured: true,
    },
  });
  console.log('✅ Sample series created:', series.title);

  // Create sample episodes
  for (let i = 1; i <= 5; i++) {
    await prisma.episode.create({
      data: {
        seriesId: series.id,
        episodeNumber: i,
        seasonNumber: 1,
        title: `Episode ${i}`,
        titleAr: `الحلقة ${i}`,
        description: `Episode ${i} of ${series.title}`,
        descriptionAr: `${series.titleAr} - الحلقة ${i}`,
        duration: 3600,
        streamUrl: `https://cdn.hoxbox.com/series/${series.id}/ep${i}.mp4`,
        hlsUrl: `https://cdn.hoxbox.com/series/${series.id}/ep${i}/master.m3u8`,
        isPremium: i > 3,
        unlockCost: 1000,
      },
    });
  }
  console.log('✅ Sample episodes created');

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
