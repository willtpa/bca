import { DataTypes, Model, Sequelize } from 'sequelize';

export class CachedScreening extends Model {
  public id!: number;
  public wallet_id!: number;
  public value!: object;
  public created_at!: Date;
  public updated_at!: Date;

  static initialize(sequelize: Sequelize) {
    CachedScreening.init({
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      wallet_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      value: {
        type: DataTypes.JSON,
        allowNull: false,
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
      tableName: 'cached_screenings',
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      timestamps: true,
    });
    return CachedScreening;
  }
}