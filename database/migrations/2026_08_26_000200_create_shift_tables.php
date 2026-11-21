<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shifts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('location_address');
            $table->decimal('location_lat', 10, 7)->nullable();
            $table->decimal('location_lng', 10, 7)->nullable();
            $table->date('shift_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->decimal('hourly_rate', 10, 2);
            $table->json('required_skills')->nullable();
            $table->json('required_certifications')->nullable();
            $table->string('status')->default('draft');
            $table->boolean('is_urgent')->default(false);
            $table->unsignedInteger('spots_available')->default(1);
            $table->unsignedInteger('spots_filled')->default(0);
            $table->string('payment_status')->default('unpaid');
            $table->string('stripe_checkout_session_id')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'shift_date']);
            $table->index('employer_id');
        });

        Schema::create('shift_applications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->string('status')->default('pending');
            $table->text('message')->nullable();
            $table->timestamp('applied_at')->useCurrent();
            $table->timestamp('updated_at')->useCurrent();

            $table->unique(['shift_id', 'worker_id']);
        });

        Schema::create('attendance', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->uuid('shift_application_id')->index();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->string('status')->default('scheduled');
            $table->timestamp('check_in_time')->nullable();
            $table->timestamp('check_out_time')->nullable();
            $table->decimal('check_in_location_lat', 10, 7)->nullable();
            $table->decimal('check_in_location_lng', 10, 7)->nullable();
            $table->decimal('check_out_location_lat', 10, 7)->nullable();
            $table->decimal('check_out_location_lng', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('ratings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('shift_id')->constrained('shifts')->cascadeOnDelete();
            $table->foreignUuid('employer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('review')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('worker_scores', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('worker_id')->index();
            $table->decimal('avg_rating', 4, 2)->nullable();
            $table->unsignedInteger('completed_shifts')->default(0);
            $table->unsignedInteger('late_checkins')->default(0);
            $table->unsignedInteger('no_shows')->default(0);
            $table->decimal('reliability_score', 5, 2)->nullable();
            $table->decimal('total_earnings', 12, 2)->nullable();
            $table->timestamp('last_calculated_at')->nullable();
            $table->timestamps();
        });

        Schema::create('worker_verifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('worker_id')->constrained('users')->cascadeOnDelete();
            $table->string('verification_status')->nullable();
            $table->string('id_type')->nullable();
            $table->string('id_status')->nullable();
            $table->string('id_document_url')->nullable();
            $table->string('id_selfie_url')->nullable();
            $table->string('id_rejection_reason')->nullable();
            $table->timestamp('id_verified_at')->nullable();
            $table->boolean('consent_given')->nullable();
            $table->timestamp('consent_given_at')->nullable();
            $table->string('background_check_status')->nullable();
            $table->string('background_check_provider')->nullable();
            $table->string('background_check_reference_id')->nullable();
            $table->text('background_check_notes')->nullable();
            $table->timestamp('background_check_completed_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->uuid('verified_by')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('worker_verifications');
        Schema::dropIfExists('worker_scores');
        Schema::dropIfExists('ratings');
        Schema::dropIfExists('attendance');
        Schema::dropIfExists('shift_applications');
        Schema::dropIfExists('shifts');
    }
};
