import {
  Entity,
  EntityEvent,
  EventPayloads,
  PathfindingEntityController,
  Audio,
  Vector3Like,
  QuaternionLike,
  World,
  Collider,
  ColliderShape,
  BlockType
} from 'hytopia';

import GamePlayerEntity from './GamePlayerEntity';
import CoinStackEntity from './CoinStackEntity';

const PET_FOLLOW_DISTANCE = 3;
const PET_ATTACK_DISTANCE = 1.5;
const PET_SPEED = 6;
const PET_ATTACK_DAMAGE = 10;
const PET_ATTACK_INTERVAL_MS = 1000;

export interface PetEntityOptions {
  owner: GamePlayerEntity;
  health?: number;
  petType?: string;
}

export default class PetEntity extends Entity {
  public health: number;
  public maxHealth: number;
  public owner: GamePlayerEntity;
  
  private _attackTarget: CoinStackEntity | undefined;
  private _lastAttackTime = 0;
  private _attackAudio: Audio;
  public _isAttacking = false;

  public constructor(options: PetEntityOptions) {

    super({
      name: `${options.owner.player.username}'s Pet`,
      modelUri: 'models/npcs/pitlord.gltf',
      modelScale: 1.5,
      controller: new PathfindingEntityController(),
      tag: 'pet',
      modelLoopedAnimations: [ 'idle' ],
      rigidBodyOptions: {
      colliders: [
        {
          shape: ColliderShape.BLOCK,
          halfExtents: {x: 0.75, y: 1.25, z: 1},
        }
      ]
    }
    });

    this.owner = options.owner;
    this.health = options.health || 50;
    this.maxHealth = this.health;

    this._attackAudio = new Audio({
      attachedToEntity: this,
      uri: 'audio/sfx/pet-attack.mp3',
      loop: false,
      volume: 0.4,
    });

    this.on(EntityEvent.TICK, this._onTick);
  }

  public attackTarget(target: CoinStackEntity) {
    this._attackTarget = target;
    this._isAttacking = true;
    
    // Show target health UI
    this.owner.player.ui.sendData({
      type: 'target-health',
      show: true,
      health: target.health,
      maxHealth: target.maxHealth,
      name: target.name
    });
  }

  public takeDamage(damage: number) {
    this.health = Math.max(0, this.health - damage);
    
    // Update owner's UI
    this.owner.player.ui.sendData({
      type: 'player-stats',
      petHealth: this.health,
      petMaxHealth: this.maxHealth
    });

    // Red tint for damage feedback
    this.setTintColor({ r: 255, g: 0, b: 0 });
    setTimeout(() => {
      if (this.isSpawned) {
        this.setTintColor({ r: 255, g: 255, b: 255 });
      }
    }, 200);
  }

  private _onTick = (payload: EventPayloads[EntityEvent.TICK]) => {
    if (!this.isSpawned || !this.world) return;

    const { tickDeltaMs } = payload;
    const controller = this.controller as PathfindingEntityController;

    // If we have an attack target, focus on that
    if (this._attackTarget && this._attackTarget.isSpawned) {
      const distanceToTarget = this._getDistanceTo(this._attackTarget);
      
      if (distanceToTarget <= PET_ATTACK_DISTANCE) {
        // Close enough to attack
        const now = performance.now();
        if (now - this._lastAttackTime >= PET_ATTACK_INTERVAL_MS) {
          this._performAttack();
          this._lastAttackTime = now;
        }
        // Face the target while attacking
        controller.face(this._attackTarget.position, PET_SPEED * 2);
      } else {
        // Move towards target
        controller.move(this._attackTarget.position, PET_SPEED);
        controller.face(this._attackTarget.position, PET_SPEED * 2);
      }
    } else {
      // No target, follow owner
      this._followOwner(controller);
      
      // Clear target UI if we had one
      if (this._isAttacking) {
        this._isAttacking = false;
        this.owner.player.ui.sendData({
          type: 'target-health',
          show: false
        });
      }
      this._attackTarget = undefined;
    }

  }

  private _followOwner(controller: PathfindingEntityController) {
    const distanceToOwner = this._getDistanceTo(this.owner);

    controller.face(this.owner.position, 10);
    
    if (distanceToOwner > PET_FOLLOW_DISTANCE) {
      // Move towards owner
      controller.move(this.owner.position, PET_SPEED);
      this.startModelLoopedAnimations(['stomp']);
    } else {
      this.stopAllModelAnimations(['idle']);
    }
  }

  private _performAttack() {
    if (!this._attackTarget || !this.world) return;

    // Deal damage to target
    this._attackTarget.takeDamage(PET_ATTACK_DAMAGE, this.owner);
    
    // Play attack animation and sound
    const animation = Math.floor(Math.random() * 100) < 50 ? ['slash'] : ['beam'];
    
    this.startModelOneshotAnimations(animation);
    console.log(animation)
    this._attackAudio.play(this.world, true);

    // Update target health UI
    this.owner.player.ui.sendData({
      type: 'target-health',
      health: this._attackTarget.health,
      maxHealth: this._attackTarget.maxHealth
    });
  }

  private _getDistanceTo(entity: Entity): number {
    const dx = entity.position.x - this.position.x;
    const dy = entity.position.y - this.position.y;
    const dz = entity.position.z - this.position.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
}