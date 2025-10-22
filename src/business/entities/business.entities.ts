// business/entities/business.entity.ts
import { User } from 'src/user/entities/user.entity';
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToOne, JoinColumn } from 'typeorm';

@Entity('businesses')
export class Business {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  businessName: string;

  @Column()
  businessAddress: string;

  @Column()
  industry: string;

  @Column()
  employeeCount: string;

  @Column()
  monthlyQueries: string;

  @Column({ nullable: true })
  shopifyAccessToken?: string;

  @Column({ nullable: true })
  shopifyStoreUrl?: string;

  @Column({ nullable: true })
  shopifyStoreName?: string;

  @Column({ default: false })
  isShopifyConnected: boolean;

  @Column({ nullable: true })
  shopifyConnectedAt?: Date;

  // Relations
  @OneToOne(() => User, user => user.business)
  @JoinColumn()
  user: User;

  @Column()
  userId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}