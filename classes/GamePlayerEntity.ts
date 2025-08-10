import {
  DefaultPlayerEntity,
  DefaultPlayerEntityController,
  BaseEntityControllerEvent,
  EventPayloads,
  Player,
  PlayerCameraMode,
  Vector3Like,
  QuaternionLike,
  World,
  Audio,
  Light,
  LightType
} from 'hytopia';

import PetEntity from './PetEntity';
import CoinStackEntity from './CoinStackEntity';
import CoinEntity from './CoinEntity';

const BASE_HEALTH = 100;
const INTERACTION_RANGE = 15;

export default class GamePlayerEntity extends DefaultPlayerEntity {
  public health: number;
  public maxHealth: number;
  public coins: number;
  public pet: PetEntity;

  private _damageAudio: Audio;
  private _collectAudio: Audio;
  private _light: Light;

  public get playerController(): DefaultPlayerEntityController {
    return this.controller as DefaultPlayerEntityController;
  }

  public constructor(player: Player) {
    super({
      player,
      name: 'Player',
      modelUri: 'models/players/player.gltf',
      modelScale: 1,
    });

    // Player setup
    this.playerController.autoCancelMouseLeftClick = false;
    this.player.ui.load('ui/index.html');
    this.player.camera.setMode(PlayerCameraMode.THIRD_PERSON);
    this.player.camera.setOffset({ x: 0, y: 0.5, z: 0 });

    // Stats
    this.health = BASE_HEALTH;
    this.maxHealth = BASE_HEALTH;
    this.coins = 0;

    // Create pet
    this.pet = new PetEntity({ owner: this });

    // Audio
    this._damageAudio = new Audio({
      attachedToEntity: this,
      uri: 'audio/sfx/player-hurt.mp3',
      loop: false,
      volume: 0.7,
    });

    this._collectAudio = new Audio({
      attachedToEntity: this,
      uri: 'audio/sfx/coin-collect.mp3',
      loop: false,
      volume: 0.5,
    });

    this.playerController.on(BaseEntityControllerEvent.TICK_WITH_PLAYER_INPUT, this._onTickWithPlayerInput);
  }

  public override spawn(world: World, position: Vector3Like, rotation?: QuaternionLike): void {
    super.spawn(world, position, rotation);

    // Spawn pet near player
    const petPosition = {
      x: position.x + 10,
      y: position.y + 15,
      z: position.z + 10
    };
    this.pet.spawn(world, petPosition);


    // Update UI
    this._updatePlayerUI();
  }

  public addCoins(amount: number) {
    this.coins += amount;
    this._updatePlayerUI();
    
    if (this.world) {
      this._collectAudio.play(this.world, true);
    }
  }

  public takeDamage(damage: number) {
    if (!this.isSpawned || !this.world) {
      return;
    }

    this.health = Math.max(0, this.health - damage);
    this._updatePlayerUI();

    this._damageAudio.play(this.world, true);
  }

  private _onTickWithPlayerInput = (payload: EventPayloads[BaseEntityControllerEvent.TICK_WITH_PLAYER_INPUT]) => {
    const { input } = payload;

    if (input.ml) {
      this._handleClick();
      input.ml = false;
    }
  }

  private _handleClick() {
    if (!this.world) return;

    // Raycast to see what player clicked on
    const origin = {
      x: this.position.x,
      y: this.position.y + this.player.camera.offset.y,
      z: this.position.z,
    };
    const direction = this.player.camera.facingDirection;

    const raycastHit = this.world.simulation.raycast(origin, direction, INTERACTION_RANGE, {
      filterExcludeRigidBody: this.rawRigidBody,
    });

    const hitEntity = raycastHit?.hitEntity;

    if (hitEntity instanceof CoinStackEntity) {
      // Command pet to attack this coin stack
      if(!this.pet._isAttacking){
        this.pet.attackTarget(hitEntity);
      } else {
        setTimeout(() => {this.pet.attackTarget(hitEntity)}, 15000)
      }
      hitEntity?.setTintColor({r: 255, g: 0, b:0});
    } else if (hitEntity instanceof CoinEntity) {
      // Player clicked directly on a coin, collect it
      hitEntity.collect(this);
    }
  }

  private _updatePlayerUI() {
    if (!this.player) return;

    this.player.ui.sendData({
      type: 'player-stats',
      health: this.health,
      maxHealth: this.maxHealth,
      petHealth: this.pet?.health || 0,
      petMaxHealth: this.pet?.maxHealth || 0,
      coins: this.coins
    });
  }
}