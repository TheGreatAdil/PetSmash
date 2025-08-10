import {
  Entity,
  RigidBodyType,
  Audio,
  Vector3Like,
  QuaternionLike,
  World,
  ColliderShape
} from 'hytopia';

import GamePlayerEntity from './GamePlayerEntity';
import CoinEntity from './CoinEntity';

export interface CoinStackEntityOptions {
  health?: number;
  coinValue?: number;
  coinCount?: number;
}

export default class CoinStackEntity extends Entity {
  public health: number;
  public maxHealth: number;
  public coinValue: number;
  public coinCount: number;

  private _breakAudio: Audio;

  public constructor(options: CoinStackEntityOptions = {}) {
    super({
      name: 'Coin Stack',
      modelUri: 'models/npcs/skeleton.gltf',
      modelScale: 1,
      modelLoopedAnimations: ['idle'],
      rigidBodyOptions: {
        type: RigidBodyType.FIXED,
      },
      tag: 'coin-stack'
    });

    this.health = options.health || 100;
    this.maxHealth = this.health;
    this.coinValue = options.coinValue || 1;
    this.coinCount = options.coinCount || 10;

    this._breakAudio = new Audio({
      attachedToEntity: this,
      uri: '\audio\sfx\entity\mindflayer\mindflayer-hurt.mp3',
      loop: false,
      volume: 0.6,
    });
  }

  public takeDamage(damage: number, fromPlayer: GamePlayerEntity) {
    if (!this.isSpawned || !this.world) return;

    this.health = Math.max(0, this.health - damage);

    // Visual feedback
    this.setTintColor({ r: 255, g: 0, b: 0 });
    setTimeout(() => {
      if (this.isSpawned) {
        this.setTintColor({ r: 255, g: 255, b: 255 });
      }
    }, 100);

    // Check if destroyed
    if (this.health <= 0) {
      this._breakIntoCoins(fromPlayer);
    }
  }

  private _breakIntoCoins(player: GamePlayerEntity) {
    if (!this.world) return;

    // Play break sound
    this._breakAudio.play(this.world, true);

    // Hide target health UI
    player.player.ui.sendData({
      type: 'target-health',
      show: false
    });

    // Create individual coins
    for (let i = 0; i < this.coinCount; i++) {
      const coin = new CoinEntity({
        value: this.coinValue
      });

      // Random position around the stack
      const angle = (i / this.coinCount) * Math.PI * 2;
      const radius = 1 + Math.random() * 2;
      const coinPosition = {
        x: this.position.x + Math.cos(angle) * radius,
        y: this.position.y + 0.5 + Math.random() * 1,
        z: this.position.z + Math.sin(angle) * radius
      };

      coin.spawn(this.world, coinPosition);
    }

    // Remove the stack
    this.despawn();
  }
}