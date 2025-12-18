import { DataTypes, Model, Sequelize } from 'sequelize';
import { CachedScreening } from './cached-screening';

export class AuthorizedWallet extends Model {
  public id!: number;
  public entity!: string; 
  public address!: string;
  public whitelisted!: boolean;
  public created_at!: Date;
  public updated_at!: Date;

  public screenings?: CachedScreening[];


  static initialize(sequelize: Sequelize) {
    AuthorizedWallet.init({
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      entity: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      address: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      whitelisted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    }, {
      sequelize,
      tableName: 'authorized_wallets',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      timestamps: true,
    });

    return AuthorizedWallet;
  }
}