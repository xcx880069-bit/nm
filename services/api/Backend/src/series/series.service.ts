import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

// Whitelist of allowed sortBy fields to prevent injection
const ALLOWED_SORT_FIELDS = [
  'createdAt',
  'updatedAt',
  'title',
  'rating',
  'viewCount',
  'releaseYear',
  'publishedAt',
] as const;

type AllowedSortField = (typeof ALLOWED_SORT_FIELDS)[number];

@Injectable()
export class SeriesService {
  constructor(private prisma: PrismaService) {}

  private validateSortBy(sortBy: string): AllowedSortField {
    if (!ALLOWED_SORT_FIELDS.includes(sortBy as AllowedSortField)) {
      throw new BadRequestException(
        `Invalid sortBy field. Allowed values: ${ALLOWED_SORT_FIELDS.join(', ')}`,
      );
    }
    return sortBy as AllowedSortField;
  }

  private capLimit(limit: number): number {
    return Math.min(Math.max(1, limit), 100);
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    featured?: boolean;
    sortBy?: string;
  }) {
    const { page = 1, limit = 20, category, search, featured, sortBy = 'createdAt' } = params;
    const cappedLimit = this.capLimit(limit);
    const safeSortBy = this.validateSortBy(sortBy);
    const skip = (page - 1) * cappedLimit;

    const where: any = {
      deletedAt: null,
      ...(category && { category: { slug: category } }),
      ...(featured !== undefined && { isFeatured: featured }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { titleAr: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, total] = await Promise.all([
      this.prisma.series.findMany({
        where,
        include: {
          category: true,
          _count: { select: { episodes: true } },
        },
        orderBy: { [safeSortBy]: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.series.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async findById(id: string) {
    const series = await this.prisma.series.findUnique({
      where: { id },
      include: {
        category: true,
        episodes: {
          where: { deletedAt: null },
          orderBy: [{ seasonNumber: 'asc' }, { episodeNumber: 'asc' }],
        },
        _count: { select: { likes: true, watchHistory: true } },
      },
    });

    if (!series) {
      throw new NotFoundException('Series not found');
    }

    return series;
  }

  async getFeatured() {
    return this.prisma.series.findMany({
      where: { isFeatured: true, deletedAt: null },
      include: { category: true },
      take: 10,
      orderBy: { rating: 'desc' },
    });
  }

  async getByCategory(categorySlug: string, page = 1, limit = 20) {
    const cappedLimit = this.capLimit(limit);
    const skip = (page - 1) * cappedLimit;

    const [items, total] = await Promise.all([
      this.prisma.series.findMany({
        where: { category: { slug: categorySlug }, deletedAt: null },
        include: { category: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.series.count({
        where: { category: { slug: categorySlug }, deletedAt: null },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async search(query: string, page = 1, limit = 20) {
    const cappedLimit = this.capLimit(limit);
    const skip = (page - 1) * cappedLimit;

    const where: Prisma.SeriesWhereInput = {
      deletedAt: null,
      OR: [
        { title: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
        { titleAr: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
        { description: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
        { descriptionAr: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.series.findMany({
        where,
        include: { category: true },
        orderBy: { rating: 'desc' },
        skip,
        take: cappedLimit,
      }),
      this.prisma.series.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit: cappedLimit,
      totalPages: Math.ceil(total / cappedLimit),
    };
  }

  async incrementViews(id: string) {
    await this.prisma.series.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    // Track in analytics
    await this.prisma.seriesView.upsert({
      where: {
        seriesId_date: {
          seriesId: id,
          date: new Date(),
        },
      },
      create: { seriesId: id, date: new Date(), views: 1 },
      update: { views: { increment: 1 } },
    });
  }

  async getCategories() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
  }

  async getTrending() {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Get series with most views in the last week
    const views = await this.prisma.seriesView.groupBy({
      by: ['seriesId'],
      _sum: { views: true },
      orderBy: { _sum: { views: 'desc' } },
      where: { date: { gte: weekAgo } },
      take: 20,
    });

    const seriesIds = views.map((v) => v.seriesId);
    const viewCountMap = new Map(views.map((v) => [v.seriesId, v._sum.views || 0]));

    const series = await this.prisma.series.findMany({
      where: { id: { in: seriesIds }, deletedAt: null },
      include: { category: true },
    });

    // Sort by view count from groupBy result
    series.sort((a, b) => (viewCountMap.get(b.id) || 0) - (viewCountMap.get(a.id) || 0));

    return series;
  }
}
